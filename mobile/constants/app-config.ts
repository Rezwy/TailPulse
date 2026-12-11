import { clusterApiUrl } from '@solana/web3.js';
import { SolanaCluster } from '@wallet-ui/react-native-web3js';
import { getProxyBaseUrl } from '@/src/api';

function buildRpcUrl(network: 'mainnet' | 'devnet'): string {
  const proxyBase = process.env.EXPO_PUBLIC_PROXY_URL?.trim();
  if (proxyBase) {
    return `${getProxyBaseUrl()}/api/rpc?network=${network}`;
  }
  return network === 'devnet'
    ? clusterApiUrl('devnet')
    : clusterApiUrl('mainnet-beta');
}

export class AppConfig {
  static name = 'TailPulse';
  static uri = 'https://tailpulse.app';
  static networks: SolanaCluster[] = [
    {
      id: 'solana:mainnet',
      label: 'Mainnet',
      url: buildRpcUrl('mainnet'),
    },
    {
      id: 'solana:devnet',
      label: 'Devnet',
      url: buildRpcUrl('devnet'),
    },
  ];
}
