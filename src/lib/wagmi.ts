'use client';

import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { http } from 'viem';
import { createConfig } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { arbitrum, base, degen, mainnet } from 'wagmi/chains';
import { POIDH_CHAINS } from '@/lib/chains';
import { hasWalletConnectProjectId, walletConnectProjectId } from '@/lib/wallet';

const chains = [mainnet, arbitrum, base, degen] as const;

const transports = {
  [mainnet.id]: http(POIDH_CHAINS.ethereum.rpcUrls[0]),
  [arbitrum.id]: http(POIDH_CHAINS.arbitrum.rpcUrls[0]),
  [base.id]: http(POIDH_CHAINS.base.rpcUrls[0]),
  [degen.id]: http(POIDH_CHAINS.degen.rpcUrls[0]),
};

export const hasWalletConnect = hasWalletConnectProjectId();

export const wagmiConfig = hasWalletConnect
  ? getDefaultConfig({
      appName: 'poidhmp',
      projectId: walletConnectProjectId(),
      chains,
      transports,
      ssr: true,
    })
  : createConfig({
      chains,
      connectors: [injected({ shimDisconnect: true })],
      transports,
      ssr: true,
    });
