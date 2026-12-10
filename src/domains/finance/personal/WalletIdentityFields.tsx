import { useRef, useState } from 'react';
import { ExternalLink, Landmark, RotateCcw } from 'lucide-react';
import type { BankAccount, BankAccountType, BankPresetId, CreditCard, WalletStyle } from './ledger';
import { bankLogoPath, bankPresets, inferBankPreset } from './walletBranding';
import { getBankAccountOptions, getBankCardModels, getCardModel } from './walletCatalog';
import { walletArtwork } from './walletArtwork';
import WalletInstrument from './WalletInstrument';
import CreditCardVisual from './CreditCardVisual';
import { useFinancePrivacy } from './useFinancePrivacy';
import './WalletIdentityFields.css';
import { HubSelect } from '@/shared/components/HubSelect';

type Props = { kind: 'account'; instrument?: BankAccount } | { kind: 'card'; instrument?: CreditCard; virtual: boolean };
const control = 'w-full rounded-xl border border-text-muted/25 bg-surface-bg px-3 py-2.5 text-sm !text-text-main focus-visible:outline-2 focus-visible:outline-primary-500';
const accountTypes: ReadonlyArray<{ id: BankAccountType; name: string }> = [
  { id: 'checking', name: 'Conta corrente' }, { id: 'digital', name: 'Conta digital' },
  { id: 'savings', name: 'Poupança' }, { id: 'salary', name: 'Conta salário' },
  { id: 'investment', name: 'Conta de investimento' },
];
const finishes: ReadonlyArray<{ id: WalletStyle; name: string }> = [
  { id: 'solid', name: 'Sólido' }, { id: 'gradient', name: 'Degradê' }, { id: 'metallic', name: 'Metálico' },
  { id: 'brushed', name: 'Escovado' }, { id: 'glass', name: 'Vidro' }, { id: 'holographic', name: 'Holográfico' },
];
const networks = [
  ['mastercard', 'Mastercard'], ['visa', 'Visa'], ['elo', 'Elo'], ['amex', 'American Express'],
  ['hipercard', 'Hipercard'], ['other', 'Outra bandeira'],
] as const;

/** One state owns bank, product and appearance, so changing issuer updates the preview and submitted fields together. */
export default function WalletIdentityFields(props: Props) {
  const { kind, instrument } = props;
  const account = kind === 'account' ? instrument : undefined;
  const card = kind === 'card' ? instrument : undefined;
  const requestedBank = instrument?.bankPreset || inferBankPreset(instrument?.bank || '');
  const initialPreset = bankPresets.find(preset => preset.id === requestedBank) || bankPresets.find(preset => preset.id === 'custom')!;
  const initialBank = initialPreset.id;
  const [bank, setBank] = useState<BankPresetId>(initialBank);
  const [customBank, setCustomBank] = useState(instrument?.bank || '');
  const [name, setName] = useState(instrument?.name || '');
  const nameEdited = useRef(Boolean(instrument?.name));
  const [productId, setProductId] = useState(account?.accountProductId || card?.cardModelId || '');
  const [accountType, setAccountType] = useState<BankAccountType>(account?.accountType || 'checking');
  const initialModel = getCardModel(initialBank, card?.cardModelId);
  const initialAccount = getBankAccountOptions(initialBank).find(item => item.id === account?.accountProductId);
  const [brand, setBrand] = useState(card?.brand || initialModel?.brand || 'other');
  const [color, setColor] = useState(instrument?.color || initialModel?.color || initialAccount?.color || initialPreset.color);
  const [style, setStyle] = useState<WalletStyle>(instrument?.style || initialModel?.style || initialAccount?.style || initialPreset.style);
  const preset = bankPresets.find(item => item.id === bank)!;
  const accounts = getBankAccountOptions(bank);
  const models = getBankCardModels(bank);
  const selectedAccount = accounts.find(item => item.id === productId);
  const selectedModel = kind === 'card' ? getCardModel(bank, productId) : undefined;
  const bankName = bank === 'custom' ? customBank : preset.name;
  const logo = bankLogoPath(bank);
  const masked = useFinancePrivacy();
  const networkName = networks.find(item => item[0] === brand)?.[1] || brand;
  const modelName = selectedModel?.name || selectedAccount?.name;
  const sourceUrl = selectedModel?.sourceUrl || selectedAccount?.sourceUrl;
  const artwork = walletArtwork(selectedModel?.artworkUrl);
  const referenceColor = selectedModel?.color || selectedAccount?.color || preset.color;
  const referenceStyle = selectedModel?.style || selectedAccount?.style || preset.style;
  const personalized = color !== referenceColor || style !== referenceStyle;

  function suggestName(value: string) { if (!nameEdited.current) setName(value); }
  function changeBank(value: BankPresetId) {
    const next = bankPresets.find(item => item.id === value)!;
    setBank(value);
    setColor(next.color);
    setStyle(next.style);
    setBrand('other');
    const firstAccount = kind === 'account' ? getBankAccountOptions(value)[0] : undefined;
    setProductId(firstAccount?.id || '');
    if (firstAccount) {
      setAccountType(firstAccount.accountType);
      setColor(firstAccount.color);
      setStyle(firstAccount.style);
    }
    suggestName(firstAccount?.name || (value === 'custom' ? '' : next.name));
  }
  function chooseProduct(value: string) {
    setProductId(value);
    const product = kind === 'card' ? getCardModel(bank, value) : accounts.find(item => item.id === value);
    setColor(product?.color || preset.color);
    setStyle(product?.style || preset.style);
    if (kind === 'card') setBrand(getCardModel(bank, value)?.brand || 'other');
    else if (product && 'accountType' in product) setAccountType(product.accountType);
    if (product) suggestName(product.name);
  }

  return <section className="wallet-identity-fields" aria-label={kind === 'card' ? 'Identidade do cartão' : 'Identidade da conta'}>
    <div className="wallet-identity-controls">
      <label className="wallet-identity-field">{kind === 'card' ? 'Banco emissor' : 'Banco da conta'}
        <HubSelect aria-label={kind === 'card' ? 'Banco emissor' : 'Banco da conta'} name="bankPreset" className={control} value={bank} onChange={event => changeBank(event.target.value as BankPresetId)}>
          {bankPresets.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </HubSelect>
      </label>
      {bank === 'custom' ? <label className="wallet-identity-field">Banco ou instituição
        <input aria-label="Banco ou instituição" name="bank" value={customBank} onChange={event => setCustomBank(event.target.value)} className={control} required maxLength={80} placeholder="Nome da instituição" />
      </label> : <input type="hidden" name="bank" value={bankName} />}
      <label className="wallet-identity-field">{kind === 'card' ? 'Modelo do cartão' : 'Produto da conta'}
        <HubSelect aria-label={kind === 'card' ? 'Modelo do cartão' : 'Produto da conta'} className={control} name={kind === 'card' ? 'cardModelId' : 'accountProductId'} value={productId} onChange={event => chooseProduct(event.target.value)}>
          <option value="">{kind === 'card' ? 'Outro modelo / personalizado' : 'Outro produto / configuração manual'}</option>
          {kind === 'card' ? models.map(item => <option key={item.id} value={item.id}>{item.name} · {item.category} · {networks.find(network => network[0] === item.brand)?.[1] || item.brand}</option>)
            : accounts.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          {productId && !selectedModel && !selectedAccount && <option value={productId}>Modelo salvo anteriormente</option>}
        </HubSelect>
      </label>
      <label className="wallet-identity-field">{kind === 'card' ? 'Nome do cartão' : 'Nome da conta'}
        <input aria-label={kind === 'card' ? 'Nome do cartão' : 'Nome da conta'} name="name" className={control} required maxLength={80} value={name} onChange={event => { nameEdited.current = true; setName(event.target.value); }} placeholder={kind === 'card' ? 'Meu cartão do dia a dia' : 'Minha conta do dia a dia'} />
      </label>
      {kind === 'card' ? <label className="wallet-identity-field">Bandeira
        {selectedModel ? <><input aria-label="Bandeira" className={control} value={networkName} readOnly /><input type="hidden" name="brand" value={brand} /></>
          : <HubSelect aria-label="Bandeira" name="brand" className={control} value={brand} onChange={event => setBrand(event.target.value)}>{networks.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</HubSelect>}
      </label> : <label className="wallet-identity-field">Tipo de conta
        {selectedAccount ? <><input aria-label="Tipo de conta" readOnly className={control} value={accountTypes.find(item => item.id === accountType)?.name || accountType} /><input name="accountType" type="hidden" value={accountType} /></>
          : <HubSelect aria-label="Tipo de conta" name="accountType" className={control} value={accountType} onChange={event => setAccountType(event.target.value as BankAccountType)}>{accountTypes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</HubSelect>}
      </label>}
      {!modelName && <p className="wallet-identity-note">{bank === 'custom' ? 'Configure a instituição e a aparência como preferir.' : 'Escolha um produto do catálogo ou mantenha uma configuração manual para o seu modelo.'}</p>}
    </div>
    <div className="wallet-identity-preview" aria-label="Prévia da aparência">
      {props.kind === 'card' ? <CreditCardVisual variant="preview" masked={masked}
        card={{ name, bank: bankName, bankPreset: bank, brand, color, style, cardModelId: productId, virtual: props.virtual }} />
      : <WalletInstrument kind="bank" name={name || bankName || 'Prévia'} color={color} finish={style}
        frontDescription={[bankName, name, modelName, accountTypes.find(item => item.id === accountType)?.name].filter(Boolean).join('. ')}
        backDescription="Prévia de referência. Os seus dados de saldo, limite e vencimento são configurados no formulário."
        front={<>
          <span className="flex items-center justify-between gap-2">
            <span className="personal-instrument-issuer">{logo ? <img data-bank={bank} src={logo} className="personal-wallet-brand-logo" alt="" /> : <Landmark size={19} />}<span className="truncate">{bankName || 'Seu banco'}</span></span>
          </span>
          <span className="grid gap-1 min-w-0"><span className="personal-instrument-name">{name || modelName || 'Sua carteira'}</span>
            <span className="personal-instrument-caption">{accountTypes.find(item => item.id === accountType)?.name}</span>
          </span>
        </>}
        back={<><span className="personal-instrument-name">{modelName || bankName || 'Prévia'}</span><span className="personal-instrument-caption">Conta bancária</span></>} />}
      <p className="wallet-identity-note">{personalized ? 'Aparência personalizada' : modelName ? 'Cores e categoria do modelo selecionado' : 'Cores da instituição'} · passe o mouse ou clique para ver o verso.</p>
      {artwork && <figure className="wallet-model-artwork"><img src={artwork} alt={`Referência oficial de ${modelName}`} loading="lazy" /><figcaption>Design de referência do emissor</figcaption></figure>}
      {sourceUrl && <a className="wallet-identity-source" href={sourceUrl} target="_blank" rel="noopener noreferrer">Conferir modelo no banco <ExternalLink size={13} aria-hidden="true" /></a>}
    </div>
    <details className="wallet-appearance-customization">
      <summary>Personalizar cor e acabamento</summary>
      <div className="wallet-appearance-options">
        <label className="wallet-identity-field">Cor da carteira<input type="color" aria-label="Cor da carteira" name="color" value={color} onChange={event => setColor(event.target.value)} /></label>
        <label className="wallet-identity-field">Acabamento<HubSelect aria-label="Acabamento" name="style" className={control} value={style} onChange={event => setStyle(event.target.value as WalletStyle)}>{finishes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</HubSelect></label>
        <button type="button" className="wallet-identity-reset" onClick={() => { setColor(referenceColor); setStyle(referenceStyle); }}><RotateCcw size={14} aria-hidden="true" /> Restaurar aparência de referência</button>
      </div>
    </details>
    <p className="wallet-identity-note wallet-identity-disclaimer">Prévia de referência. O desenho pode variar conforme a edição; confira o modelo que você possui.</p>
  </section>;
}
