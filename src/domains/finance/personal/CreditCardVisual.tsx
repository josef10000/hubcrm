import { CreditCard as CreditCardIcon } from 'lucide-react';
import type { CreditCard } from './ledger';
import { bankLogoPath, bankPresets, cardBrandLogo, inferBankPreset } from './walletBranding';
import { getCardModel } from './walletCatalog';
import { privateFinanceLabel } from './useFinancePrivacy';
import WalletInstrument from './WalletInstrument';
import './CreditCardVisual.css';

type Identity = Pick<CreditCard, 'name' | 'bank' | 'bankPreset' | 'brand' | 'cardModelId' | 'color' | 'style' | 'virtual'>;

const networkNames: Record<string, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  elo: 'Elo',
  amex: 'American Express',
  hipercard: 'Hipercard',
  other: '',
};

function resolveIdentity(card: Identity) {
  const inferredBank = card.bankPreset || inferBankPreset(card.bank || '');
  const bank = bankPresets.find(item => item.id === inferredBank);
  const model = getCardModel(bank?.id || 'custom', card.cardModelId);
  const color = card.color || model?.color || bank?.color || '#3e5270';
  const savedNetwork = typeof card.brand === 'string' ? card.brand.trim() : '';
  const network = savedNetwork.toLowerCase() || model?.brand || '';
  return {
    bank: bank?.id,
    issuer: card.bank || (bank && bank.id !== 'custom' ? bank.name : ''),
    issuerLogo: bankLogoPath(bank?.id),
    network,
    networkName: Object.hasOwn(networkNames, network) ? networkNames[network] : savedNetwork,
    networkLogo: cardBrandLogo(network),
    color,
    finish: card.style || model?.style || bank?.style || 'gradient',
    model,
  };
}

interface Props {
  card: Identity & Partial<Pick<CreditCard, 'lastDigits' | 'closingDay' | 'dueDay'>>;
  variant?: 'wallet' | 'preview' | 'mini';
  accountLabel?: string;
  masked: boolean;
  onInvoice?: () => void;
}

export default function CreditCardVisual({ card, variant = 'wallet', accountLabel, masked, onInvoice }: Props) {
  const { bank, issuer, issuerLogo, network, networkName, networkLogo, color, finish, model } = resolveIdentity(card);
  const name = privateFinanceLabel(card.name || model?.name || issuer || 'Cartão', masked);
  const edition = privateFinanceLabel(model?.name || name, masked);
  const issuerName = privateFinanceLabel(issuer, masked);
  const account = privateFinanceLabel(accountLabel || 'Sem vínculo', masked);
  const lastDigits = /^\d{4}$/.test(card.lastDigits ?? '') && card.lastDigits;
  const timing = (day?: number) => Number.isInteger(day) ? (masked ? '****' : String(day)) : '—';
  const tail = lastDigits ? (masked ? '****' : lastDigits) : '—';
  const cardType = card.virtual ? 'Cartão virtual' : 'Cartão físico';
  const compact = variant === 'mini';

  return (
    <WalletInstrument kind="credit" name={name} color={color} finish={finish}
      cardBank={bank} cardEdition={model?.id} compact={compact}
      onActivate={compact ? onInvoice : undefined} onTouchActivate={variant === 'wallet' ? onInvoice : undefined}
      frontDescription={['Frente', edition, issuerName, networkName, cardType].filter(Boolean).join('. ')}
      backDescription={variant === 'wallet'
        ? `Verso. Final ${tail}. Fechamento ${timing(card.closingDay)}. Vencimento ${timing(card.dueDay)}. Conta vinculada ${account}.`
        : 'Verso de referência.'}
      front={
        <span className="credit-card-face" data-virtual={Boolean(card.virtual)} data-network={network}>
          <span className="credit-card-issuer">
            {issuerLogo && <img className="credit-card-issuer-logo" alt="" src={issuerLogo} />}
            {!issuerLogo && <CreditCardIcon size={18} aria-hidden="true" />}
            {issuerName && <span>{issuerName}</span>}
          </span>
          {!card.virtual && <span className="credit-card-chip" aria-hidden="true" />}
          {networkLogo
            ? <img className="credit-card-network" src={networkLogo.src} alt={networkLogo.alt} />
            : networkName && <span className="credit-card-network credit-card-network-text">{networkName}</span>}
          <span className="credit-card-edition">
            <span className="credit-card-name">{edition}</span>
            {!compact && <span className="credit-card-caption">
              {[model?.category, variant === 'wallet' || card.virtual ? cardType : undefined].filter(Boolean).join(' · ')}
            </span>}
            {variant === 'wallet' && name !== edition && <span className="credit-card-caption credit-card-alias">{name}</span>}
          </span>
        </span>
      }
      back={
        <span className="credit-card-reverse" data-virtual={Boolean(card.virtual)}>
          {!card.virtual && <span className="credit-card-stripe" aria-hidden="true" />}
          <span className="credit-card-reverse-name">{name}</span>
          {variant === 'wallet' && <>
            <span className="credit-card-back-details">
              <span><small>Final</small><strong>{tail}</strong></span>
              <span><small>Fecha</small><strong>{timing(card.closingDay)}</strong></span>
              <span><small>Vence</small><strong>{timing(card.dueDay)}</strong></span>
            </span>
            <span className="credit-card-account"><small>Conta vinculada</small> <strong>{account}</strong></span>
          </>}
        </span>
      } />
  );
}
