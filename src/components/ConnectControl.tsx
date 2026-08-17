'use client';

import { useState } from 'react';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi';
import { POIDH_CHAINS } from '@/lib/chains';
import { compactAddress } from '@/lib/uri';
import { chainKeyFromId } from '@/lib/wallet';
import { hasWalletConnect } from '@/lib/wagmi';

export function ConnectControl() {
  return hasWalletConnect ? <RainbowConnect /> : <MissingProjectConnect />;
}

function RainbowConnect() {
  return (
    <ConnectButton.Custom>
      {({
        account,
        chain,
        mounted,
        openAccountModal,
        openChainModal,
        openConnectModal,
      }) => {
        const ready = mounted;
        const connected = ready && account && chain;
        if (!ready) {
          return <button className="btn connectBtn" type="button" disabled>connect</button>;
        }
        if (!connected) {
          return (
            <button className="btn connectBtn" type="button" onClick={openConnectModal}>
              connect
            </button>
          );
        }
        return (
          <div className="walletCluster">
            <button
              className={`btn connectBtn ${chain.unsupported ? 'warnBtn' : ''}`}
              type="button"
              onClick={openChainModal}
            >
              {chain.unsupported ? 'wrong network' : chain.name}
            </button>
            <button className="btn connectBtn" type="button" onClick={openAccountModal}>
              {account.ensName || account.displayName}
            </button>
          </div>
        );
      }}
    </ConnectButton.Custom>
  );
}

function MissingProjectConnect() {
  const { address, isConnected, chain } = useAccount();
  const { connectors, connect, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();
  const { chains, switchChain } = useSwitchChain();
  const [open, setOpen] = useState(false);
  const chainKey = chainKeyFromId(chain?.id);
  const chainLabel = chainKey ? POIDH_CHAINS[chainKey].shortName : chain?.name;

  if (isConnected && address) {
    return (
      <div className="walletCluster">
        {switchChain ? (
          <select
            className="walletChain"
            value={chain?.id ?? ''}
            onChange={(event) => switchChain({ chainId: Number(event.target.value) })}
            aria-label="switch network"
          >
            {chains.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        ) : (
          <span className="btn connectBtn">{chainLabel ?? 'network'}</span>
        )}
        <button className="btn connectBtn" type="button" onClick={() => disconnect()}>
          {compactAddress(address)}
        </button>
      </div>
    );
  }

  return (
    <div className="walletCluster">
      <button className="btn connectBtn" type="button" onClick={() => setOpen((value) => !value)}>
        connect
      </button>
      {open ? (
        <div className="walletHint" role="status">
          <p>set <code>NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID</code> to enable walletconnect. without it, a browser wallet can still connect.</p>
          {connectors.map((connector) => (
            <button
              key={connector.uid}
              className="btn primary"
              type="button"
              disabled={isPending}
              onClick={() => connect({ connector })}
            >
              {isPending ? 'connecting…' : `connect ${connector.name}`}
            </button>
          ))}
          {error ? <p className="errorNote">{error.message}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
