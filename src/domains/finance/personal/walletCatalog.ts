import type { BankAccountType, BankPresetId, WalletStyle } from './ledger';

/** Curated references, not a live offer feed or an eligibility recommendation. */
export const catalogVerifiedOn = '2026-12-02';
export type CardNetwork = 'visa' | 'mastercard' | 'elo' | 'amex' | 'hipercard' | 'other';

export interface BankAccountOption {
  id: string;
  name: string;
  accountType: BankAccountType;
  color: string;
  style: WalletStyle;
  sourceUrl: string;
}

export interface BankCardModel {
  id: string;
  bankPreset: BankPresetId;
  name: string;
  brand: CardNetwork;
  category: string;
  color: string;
  style: WalletStyle;
  sourceUrl: string;
  visualNote: string;
  /** Source-only official image. UI should use a reviewed local asset, not hotlink. */
  artworkUrl?: string;
}

const sources = {
  nubank: { account: 'https://nubank.com.br/nu/conta', card: 'https://nubank.com.br/nu/cartao', premium: 'https://nubank.com.br/ultravioleta/cartao-black' },
  itau: { account: 'https://www.itau.com.br/contas', card: 'https://www.itau.com.br/uniclass/cartoes', premium: 'https://www.itau.com.br/personnalite/cartoes/personnalite-mastercard-black' },
  bradesco: { account: 'https://banco.bradesco/html/classic/atendimento/atendimento.shtm', card: 'https://banco.bradesco/html/prime/produtos-servicos/cartoes/credito.shtm' },
  santander: { account: 'https://www.santander.com.br/contas', card: 'https://www.santander.com.br/cartao-de-credito' },
  bb: { account: 'https://www.bb.com.br/site/pra-voce/contas/', card: 'https://www.bb.com.br/site/pra-voce/cartoes-de-credito/todos-os-cartoes/' },
  caixa: { account: 'https://www.caixa.gov.br/voce/contas/Paginas/default.aspx', card: 'https://www.caixa.gov.br/voce/cartoes/credito/Paginas/default.aspx' },
  inter: { account: 'https://inter.co/pra-voce/cartoes/', card: 'https://inter.co/pra-voce/cartoes/' },
  c6: { account: 'https://www.c6bank.com.br/conta-digital/', card: 'https://www.c6bank.com.br/carbon-brand-space/card-design/' },
  btg: { account: 'https://banking.btgpactual.com/conta-corrente', card: 'https://banking.btgpactual.com/cartao-de-credito' },
  xp: { account: 'https://www.xpi.com.br/produtos/conta-digital/', card: 'https://www.xpi.com.br/produtos/cartao-de-credito/' },
  mercadopago: { account: 'https://www.mercadopago.com.br/conta', card: 'https://www.mercadopago.com.br/conta/cartao-de-credito' },
  picpay: { account: 'https://www.picpay.com/pt-br/pf/conta-digital', card: 'https://www.picpay.com/pt-br/pf/cartao-de-credito' },
  sicredi: { account: 'https://www.sicredi.com.br/site/conta-corrente/', card: 'https://www.sicredi.com.br/site/cartoes/' },
} as const;

type CatalogBank = keyof typeof sources;
const identityColors: Record<CatalogBank, string> = {
  nubank: '#820ad1', itau: '#ec7000', bradesco: '#cc092f', santander: '#ec0000',
  bb: '#0038a8', caixa: '#005ca9', inter: '#ff7a00', c6: '#252525', btg: '#003b71',
  xp: '#171717', mercadopago: '#009ee3', picpay: '#11c76f', sicredi: '#3fa110',
};

function account(bank: CatalogBank, suffix: string, name: string, accountType: BankAccountType, sourceUrl: string = sources[bank].account): BankAccountOption {
  return { id: `${bank}-${suffix}`, name, accountType, color: identityColors[bank], style: 'solid', sourceUrl };
}

/** Product labels keep digital payment accounts separate from current/savings accounts. */
export const bankAccountCatalog: Readonly<Record<BankPresetId, readonly BankAccountOption[]>> = {
  nubank: [account('nubank', 'digital', 'Conta Nubank', 'digital')],
  itau: [account('itau', 'corrente', 'Conta corrente Itaú', 'checking'), account('itau', 'poupanca', 'Poupança Itaú vinculada', 'savings'), account('itau', 'salario', 'Conta salário Itaú', 'salary')],
  bradesco: [account('bradesco', 'corrente', 'Conta corrente / Conta Fácil Bradesco', 'checking'), account('bradesco', 'poupanca', 'Conta poupança Bradesco', 'savings')],
  santander: [account('santander', 'corrente', 'Conta corrente Santander', 'checking'), account('santander', 'poupanca', 'Conta poupança Santander', 'savings'), account('santander', 'salario', 'Conta salário Santander', 'salary')],
  bb: [account('bb', 'corrente', 'Conta corrente BB', 'checking'), account('bb', 'poupanca', 'Poupança BB', 'savings'), account('bb', 'salario', 'Conta salário BB', 'salary', 'https://www.bb.com.br/site/pra-voce/autoatendimento-pela-internet/')],
  caixa: [account('caixa', 'corrente', 'Conta corrente CAIXA', 'checking'), account('caixa', 'poupanca', 'Poupança CAIXA', 'savings'), account('caixa', 'salario', 'Conta salário CAIXA', 'salary', 'https://www.caixa.gov.br/voce/contas/conta-corrente/perguntas-frequentes/Paginas/default.aspx')],
  inter: [account('inter', 'digital', 'Conta digital Inter', 'digital')],
  c6: [account('c6', 'corrente', 'Conta corrente digital C6 Bank', 'checking')],
  btg: [account('btg', 'corrente', 'Conta corrente BTG Pactual', 'checking')],
  xp: [account('xp', 'digital', 'Conta digital XP', 'digital'), account('xp', 'investimento', 'Conta investimento XP', 'investment', 'https://www.xpi.com.br/documentos/faq-pagina-de-cartoes/')],
  mercadopago: [account('mercadopago', 'digital', 'Conta digital Mercado Pago', 'digital')],
  picpay: [account('picpay', 'digital', 'Conta digital PicPay', 'digital')],
  sicredi: [account('sicredi', 'corrente', 'Conta corrente Sicredi', 'checking'), account('sicredi', 'poupanca', 'Poupança Sicredi', 'savings', 'https://www.sicredi.com.br/site/blog/financas-pessoais/como-saber-conta-corrente-poupanca/')],
  custom: [],
};

const approximateVisual = 'Cor de referência aproximada da apresentação do emissor. A edição e o acabamento do cartão físico podem variar.';
function model(bankPreset: CatalogBank, suffix: string, name: string, brand: CardNetwork, category: string, color: string, style: WalletStyle, sourceUrl: string = sources[bankPreset].card, artworkUrl?: string, visualNote: string = approximateVisual): BankCardModel {
  return { id: `${bankPreset}-${suffix}`, bankPreset, name, brand, category, color, style, sourceUrl, visualNote, ...(artworkUrl ? { artworkUrl } : {}) };
}

const interArt = 'https://central-imagens.bancointer.com.br/images-without-small-versions/';
const xpArt = 'https://web.xpi.com.br/whitelabel/wp-content/uploads/sites/23/2026/07/';

export const bankCardCatalog: Readonly<Record<BankPresetId, readonly BankCardModel[]>> = {
  nubank: [
    model('nubank', 'roxinho', 'Roxinho Gold', 'mastercard', 'Gold', '#820ad1', 'solid'),
    model('nubank', 'platinum', 'Roxinho Platinum', 'mastercard', 'Platinum', '#820ad1', 'solid'),
    model('nubank', 'ultravioleta', 'Ultravioleta', 'mastercard', 'Black', '#4c1674', 'metallic', sources.nubank.premium, 'https://www.datocms-assets.com/120597/1793314791-cartao_ultravioleta_2-4.webp?auto=format&crop=focalpoint&dpr=1&fit=crop&q=60&w=2000', 'Referência roxa metalizada da apresentação oficial Ultravioleta; Black é a categoria Mastercard, não a cor do cartão.'),
  ],
  itau: [
    model('itau', 'click-platinum', 'Itaú Click Platinum (legado)', 'mastercard', 'Platinum', '#a3a6a9', 'metallic', 'https://www.itau.com.br/cartoes/contratos', undefined, 'Referência de cartão existente documentada nos contratos do Itaú. Não implica disponibilidade de contratação de um novo Click; aparência pode variar por edição.'),
    model('itau', 'uniclass-platinum-mastercard', 'Uniclass Platinum Mastercard', 'mastercard', 'Platinum', '#9d9d9a', 'metallic', 'https://www.itau.com.br/uniclass/cartoes/cartao-de-credito-platinum-mastercard'),
    model('itau', 'uniclass-platinum-visa', 'Uniclass Platinum Visa', 'visa', 'Platinum', '#9d9d9a', 'metallic', 'https://www.itau.com.br/uniclass/cartoes/cartao-de-credito-platinum-visa'),
    model('itau', 'uniclass-black', 'Uniclass Black', 'mastercard', 'Black', '#252323', 'solid', 'https://www.itau.com.br/uniclass/cartoes/cartao-de-credito-mastercard-black', 'https://www.itau.com.br/media/dam/m/66cc910e9fe0c96e/original/592x345-pa-gina-black_1.png'),
    model('itau', 'personnalite-black', 'Personnalité Black', 'mastercard', 'Black', '#1b1b1b', 'brushed', sources.itau.premium),
  ],
  bradesco: [
    model('bradesco', 'neo-visa-platinum', 'Bradesco Neo Visa Platinum', 'visa', 'Platinum', '#232b44', 'solid', 'https://banco.bradesco/ativacao-limite-gradual/sobre-o-cartao/'),
    model('bradesco', 'exclusive-elo-mais', 'Bradesco Exclusive Elo Mais', 'elo', 'Mais', '#53504b', 'solid', 'https://banco.bradesco/cartoes/hotsitefidelidade/'),
    model('bradesco', 'prime-visa-infinite', 'Prime Visa Infinite', 'visa', 'Infinite', '#1c202a', 'solid'),
    model('bradesco', 'mastercard-black', 'Bradesco Mastercard Black', 'mastercard', 'Black', '#202020', 'brushed'),
    model('bradesco', 'elo-nanquim', 'Bradesco Elo Nanquim', 'elo', 'Nanquim', '#202020', 'solid'),
  ],
  santander: [
    model('santander', 'free-visa', 'Santander Free Visa', 'visa', 'Free', '#212121', 'solid', 'https://www.santander.com.br/cartao-de-credito/free', undefined, 'Referência aproximada do Santander Free atual. A fonte confirma a bandeira Visa, sem definir aqui uma categoria Gold ou Platinum.'),
    model('santander', 'free-mastercard', 'Santander Free Mastercard', 'mastercard', 'Free', '#212121', 'solid', 'https://www.santander.com.br/cartao-de-credito/free', undefined, 'Referência aproximada do Santander Free atual. A fonte confirma a bandeira Mastercard, sem definir aqui uma categoria Gold ou Platinum.'),
    model('santander', 'elite-visa-signature', 'Santander Elite Visa Signature', 'visa', 'Signature', '#8d8e94', 'brushed', 'https://www.santander.com.br/hotsite/elite-platinum/'),
    model('santander', 'elite-mastercard-platinum', 'Santander Elite Mastercard Platinum', 'mastercard', 'Platinum', '#8d8e94', 'brushed', 'https://www.santander.com.br/hotsite/elite-platinum/'),
    model('santander', 'unique-mastercard', 'Unique Mastercard Black', 'mastercard', 'Black', '#262626', 'solid'),
    model('santander', 'unique-visa', 'Unique Visa Infinite', 'visa', 'Infinite', '#262626', 'solid'),
    model('santander', 'unlimited-mastercard', 'Unlimited Mastercard Black', 'mastercard', 'Black', '#181818', 'brushed', 'https://www.santander.com.br/cartao-de-credito/unlimited/'),
    model('santander', 'unlimited-visa', 'Unlimited Visa Infinite', 'visa', 'Infinite', '#181818', 'brushed', 'https://www.santander.com.br/cartao-de-credito/unlimited/'),
  ],
  bb: [
    model('bb', 'facil-visa', 'Ourocard Fácil Visa', 'visa', 'Internacional', '#c8c8c8', 'metallic', 'https://www.bb.com.br/site/pra-voce/cartoes-de-credito/todos-os-cartoes/ourocard-facil/'),
    model('bb', 'visa-gold', 'Ourocard Visa Gold', 'visa', 'Gold', '#bca56b', 'metallic'),
    model('bb', 'visa-platinum', 'Ourocard Visa Platinum', 'visa', 'Platinum', '#b5b5b5', 'metallic'),
    model('bb', 'visa-infinite', 'Ourocard Visa Infinite', 'visa', 'Infinite', '#142648', 'solid'),
    model('bb', 'elo-nanquim', 'Ourocard Elo Nanquim', 'elo', 'Nanquim', '#252525', 'solid', 'https://www.bb.com.br/site/pra-voce/cartoes-de-credito/todos-os-cartoes/ourocard-elo-nanquim/'),
  ],
  caixa: [
    model('caixa', 'visa-internacional', 'CAIXA Visa Internacional', 'visa', 'Internacional', '#356d9f', 'solid', 'https://www.caixa.gov.br/voce/cartoes/credito/internacionais/Paginas/default.aspx'),
    model('caixa', 'mastercard-internacional', 'CAIXA Mastercard Internacional', 'mastercard', 'Internacional', '#356d9f', 'solid', 'https://www.caixa.gov.br/voce/cartoes/credito/internacionais/Paginas/default.aspx'),
    model('caixa', 'visa-gold', 'CAIXA Visa Gold', 'visa', 'Gold', '#c3a262', 'metallic', 'https://www.caixa.gov.br/voce/cartoes/credito/gold/Paginas/default.aspx'),
    model('caixa', 'mastercard-gold', 'CAIXA Mastercard Gold', 'mastercard', 'Gold', '#c3a262', 'metallic', 'https://www.caixa.gov.br/voce/cartoes/credito/gold/Paginas/default.aspx'),
    model('caixa', 'visa-platinum', 'CAIXA Visa Platinum', 'visa', 'Platinum', '#a5a8ac', 'metallic', 'https://www.caixa.gov.br/voce/cartoes/credito/platinum/Paginas/default.aspx'),
    model('caixa', 'visa-infinite', 'CAIXA Visa Infinite', 'visa', 'Infinite', '#171b22', 'solid', 'https://www.caixa.gov.br/voce/cartoes/credito/infinite/Paginas/default.aspx', 'https://www.caixa.gov.br/PublishingImages/Cartoes/Black_Visa_300x195px.png'),
    model('caixa', 'elo-nanquim', 'CAIXA Elo Nanquim', 'elo', 'Nanquim', '#232323', 'solid', 'https://www.caixa.gov.br/voce/cartoes/credito/nanquim/Paginas/default.aspx'),
  ],
  inter: [
    model('inter', 'gold', 'Inter Gold', 'mastercard', 'Gold', '#ff7a00', 'solid', sources.inter.card, interArt + 'cartao-one-3d/image.webp'),
    model('inter', 'platinum', 'Inter Platinum', 'mastercard', 'Platinum', '#a8a8a8', 'metallic', sources.inter.card, interArt + 'cartao-platinum-3d/image.webp'),
    model('inter', 'prime', 'Inter Prime', 'mastercard', 'Black', '#373737', 'solid', sources.inter.card, interArt + 'cartao-prime-cartoes/image.webp'),
    model('inter', 'win', 'Inter Win', 'mastercard', 'Black', '#101f35', 'brushed', sources.inter.card, interArt + 'cartao-win/image.png', 'Azul-marinho na referência oficial Inter Win, com acabamento discreto e marca em prata.'),
  ],
  c6: [
    model('c6', 'standard-silver', 'C6 Standard Silver', 'mastercard', 'Standard', '#babdbd', 'metallic', 'https://www.c6bank.com.br/blog/qual-e-a-bandeira-do-cartao-do-c6-bank', undefined, 'Referência Silver do cartão C6 Standard Mastercard. Cor e nome são personalizáveis no emissor; esta opção não representa todas as edições.'),
    model('c6', 'platinum-silver', 'C6 Platinum Silver', 'mastercard', 'Platinum', '#babdbd', 'metallic', 'https://www.c6bank.com.br/cartao-platinum/', undefined, 'Silver é a cor de referência. O C6 permite outras cores; selecione a aparência personalizada para reproduzir a sua edição.'),
    model('c6', 'carbon', 'C6 Carbon', 'mastercard', 'Black', '#1d1d1d', 'brushed', 'https://www.c6bank.com.br/cartao-c6-carbon-mastercard-black/'),
  ],
  btg: [
    model('btg', 'gold', 'BTG Pactual Gold', 'mastercard', 'Gold', '#174679', 'solid'),
    model('btg', 'platinum', 'BTG Pactual Platinum', 'mastercard', 'Platinum', '#a8b0b5', 'metallic', 'https://banking.btgpactual.com/cartao-de-credito/cartao-platinum'),
    model('btg', 'black', 'BTG Pactual Black', 'mastercard', 'Black', '#20242c', 'solid', 'https://banking.btgpactual.com/cartao-de-credito/cartao-black'),
  ],
  xp: [
    model('xp', 'one', 'XP One', 'visa', 'Infinite', '#b7b7b5', 'metallic', sources.xp.card, xpArt + 'cartao-de-credito-one.png', 'Referência prata da apresentação renovada XP One. A categoria Visa Infinite não implica cartão preto.'),
    model('xp', 'infinite', 'XP Infinite', 'visa', 'Infinite', '#262626', 'brushed', sources.xp.card, xpArt + 'cartao-de-credito-infinite.png'),
    model('xp', 'legacy', 'XP Legacy', 'visa', 'Infinite', '#999b9a', 'metallic', sources.xp.card, xpArt + 'cartao-de-credito-legacy.png'),
  ],
  mercadopago: [model('mercadopago', 'visa-gold', 'Mercado Pago Visa Gold', 'visa', 'Gold', '#171717', 'solid', 'https://www.mercadopago.com.br/blog/como-funciona-cartao-credito-mercado-pago')],
  picpay: [
    model('picpay', 'gold', 'PicPay Card Gold', 'mastercard', 'Gold', '#1c9853', 'solid'),
    model('picpay', 'platinum', 'PicPay Card Platinum', 'mastercard', 'Platinum', '#a7b3ac', 'metallic'),
    model('picpay', 'black', 'PicPay Card Black', 'mastercard', 'Black', '#1b2420', 'solid'),
  ],
  sicredi: [
    model('sicredi', 'mastercard-black', 'Sicredi Mastercard Black', 'mastercard', 'Black', '#202422', 'solid', 'https://www.sicredi.com.br/site/cartoes/cartao-sicredi-mastercard-black/'),
    model('sicredi', 'visa-infinite', 'Sicredi Visa Infinite', 'visa', 'Infinite', '#1c2922', 'solid'),
  ],
  custom: [],
};

export function getBankAccountOptions(bankPreset: BankPresetId): readonly BankAccountOption[] {
  return bankAccountCatalog[bankPreset] || [];
}
export function getBankCardModels(bankPreset: BankPresetId): readonly BankCardModel[] {
  return bankCardCatalog[bankPreset] || [];
}
export function getCardModel(bankPreset: BankPresetId, modelId?: string): BankCardModel | undefined {
  return modelId ? getBankCardModels(bankPreset).find(item => item.id === modelId) : undefined;
}
