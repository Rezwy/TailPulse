import { useState } from 'react'
import * as Haptics from 'expo-haptics'
import { Connection, LAMPORTS_PER_SOL, SystemProgram, TransactionMessage, VersionedTransaction } from '@solana/web3.js'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { useNetwork } from '@/features/network/use-network'
import { fetchSwapQuote, fetchSwapTransaction } from '@/src/api'
import type { SwapQuoteResponse } from '@/src/types'

const CONFIRM_POLL_MS = 1_200

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Polls signature status over HTTP JSON-RPC instead of `connection.confirmTransaction`,
 * because serverless HTTP RPC proxies (e.g. Vercel) do not support WebSocket `signatureSubscribe`.
 */
async function confirmSignatureByPolling(
  connection: Connection,
  signature: string,
  lastValidBlockHeight: number,
): Promise<void> {
  while (true) {
    const { value } = await connection.getSignatureStatuses([signature])
    const status = value[0]

    if (status?.err) {
      throw new Error(`Transaction failed: ${JSON.stringify(status.err)}`)
    }

    if (status && (status.confirmationStatus === 'confirmed' || status.confirmationStatus === 'finalized')) {
      return
    }

    const currentHeight = await connection.getBlockHeight('confirmed').catch(() => 0)
    if (currentHeight > lastValidBlockHeight) {
      const { value: finalCheck } = await connection.getSignatureStatuses([signature])
      const finalStatus = finalCheck[0]
      if (finalStatus?.err) {
        throw new Error(`Transaction failed: ${JSON.stringify(finalStatus.err)}`)
      }
      if (
        finalStatus &&
        (finalStatus.confirmationStatus === 'confirmed' || finalStatus.confirmationStatus === 'finalized')
      ) {
        return
      }
      throw new Error(`Signature ${signature} has expired: block height exceeded.`)
    }

    await sleep(CONFIRM_POLL_MS)
  }
}

function decodeBase64(b64: string): Uint8Array {
  const binary = globalThis.atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export interface ExecuteSwapParams {
  tokenAddress: string
  solAmount: number
  cachedQuote?: SwapQuoteResponse
}

export function useQuickSwap() {
  const { account, connect, connection, signTransactions } = useMobileWallet()
  const { selectedNetwork, getExplorerUrl } = useNetwork()
  const [executingAmount, setExecutingAmount] = useState<number | null>(null)
  const [txSignature, setTxSignature] = useState<string | null>(null)
  const [txError, setTxError] = useState<string | null>(null)

  const isDevnet = selectedNetwork.id === 'solana:devnet'

  const executeSwap = async ({ tokenAddress, solAmount, cachedQuote }: ExecuteSwapParams) => {
    setTxError(null)
    setTxSignature(null)
    setExecutingAmount(solAmount)

    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
      const activeAccount = account ?? (await connect())

      if (isDevnet) {
        const latestBlockhash = await connection.getLatestBlockhash('confirmed')

        const msg = new TransactionMessage({
          payerKey: activeAccount.publicKey,
          recentBlockhash: latestBlockhash.blockhash,
          instructions: [
            SystemProgram.transfer({
              fromPubkey: activeAccount.publicKey,
              toPubkey: activeAccount.publicKey,
              lamports: Math.round(0.001 * LAMPORTS_PER_SOL),
            }),
          ],
        }).compileToV0Message()

        const tx = new VersionedTransaction(msg)
        const signedTx = await signTransactions(tx)
        const sig = await connection.sendRawTransaction(signedTx.serialize(), {
          skipPreflight: false,
          preflightCommitment: 'confirmed',
          maxRetries: 3,
        })

        await confirmSignatureByPolling(connection, sig, latestBlockhash.lastValidBlockHeight)
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        setTxSignature(sig)
        return sig
      }

      const amountLamports = String(Math.round(solAmount * LAMPORTS_PER_SOL))
      const quote =
        cachedQuote ??
        (await fetchSwapQuote({
          outputMint: tokenAddress,
          amountLamports,
          slippageBps: 150,
        }))

      if (!quote?.quoteResponse) {
        throw new Error('Unable to fetch Jupiter quote for this token')
      }

      const [{ swapTransaction }, latestBlockhash] = await Promise.all([
        fetchSwapTransaction({
          quoteResponse: quote.quoteResponse,
          userPublicKey: activeAccount.publicKey.toBase58(),
        }),
        connection.getLatestBlockhash('confirmed'),
      ])

      const txBytes = decodeBase64(swapTransaction)
      const tx = VersionedTransaction.deserialize(txBytes)

      const signedTx = await signTransactions(tx)
      const sig = await connection.sendRawTransaction(signedTx.serialize(), {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
        maxRetries: 3,
      })

      await confirmSignatureByPolling(connection, sig, latestBlockhash.lastValidBlockHeight + 60)
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      setTxSignature(sig)
      return sig
    } catch (err) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
      const message =
        err instanceof Error ? err.message : isDevnet ? 'Devnet MWA transaction failed' : 'Swap execution failed'
      setTxError(message)
      return null
    } finally {
      setExecutingAmount(null)
    }
  }

  const clearStatus = () => {
    setTxError(null)
    setTxSignature(null)
  }

  return {
    account,
    isDevnet,
    executing: executingAmount !== null,
    executingAmount,
    txSignature,
    txError,
    getExplorerUrl,
    executeSwap,
    clearStatus,
  }
}
