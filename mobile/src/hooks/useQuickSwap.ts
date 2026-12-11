import { useState } from 'react'
import * as Haptics from 'expo-haptics'
import { LAMPORTS_PER_SOL, SystemProgram, TransactionMessage, VersionedTransaction } from '@solana/web3.js'
import { useMobileWallet } from '@wallet-ui/react-native-web3js'
import { useNetwork } from '@/features/network/use-network'
import { fetchSwapQuote, fetchSwapTransaction } from '@/src/api'
import type { SwapQuoteResponse } from '@/src/types'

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
  const { account, connect, connection, signAndSendTransactions } = useMobileWallet()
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
        const {
          context: { slot: minContextSlot },
          value: latestBlockhash,
        } = await connection.getLatestBlockhashAndContext()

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
        const sig = await signAndSendTransactions(tx, minContextSlot)
        await connection.confirmTransaction({ signature: sig, ...latestBlockhash }, 'confirmed')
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

      const [
        { swapTransaction },
        {
          context: { slot: minContextSlot },
        },
      ] = await Promise.all([
        fetchSwapTransaction({
          quoteResponse: quote.quoteResponse,
          userPublicKey: activeAccount.publicKey.toBase58(),
        }),
        connection.getLatestBlockhashAndContext(),
      ])

      const txBytes = decodeBase64(swapTransaction)
      const tx = VersionedTransaction.deserialize(txBytes)

      const sig = await signAndSendTransactions(tx, minContextSlot)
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
