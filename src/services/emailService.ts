import { Resend } from 'resend';
import { serviceSecret } from '../../api/_operations/resolver181.js';

async function mailer(){
  const key=await serviceSecret('resend')
  if(!key)throw new Error('Envio de e-mail indisponível')
  return new Resend(key)
}

const FROM_EMAIL = process.env.HUB_FROM_EMAIL || 'Hub Symples <contato@contato.hubsymples.com.br>';
const REPLY_TO_EMAIL = process.env.HUB_REPLY_TO_EMAIL || 'contato@hubsymples.com.br';

const TEMPLATE_IDS = {
  BOAS_VINDAS_SUBSCRIPTION: 'first-invoice-payment', 
  BOAS_VINDAS_LINK: 'invoice-payment',
  FATURA_EMITIDA: 'nova-fatura-disponvel',
  PAGAMENTO_RECEBIDO: 'pagamento-recebido',
  AVISO_VENCIMENTO: 'fatura-vencimento',
};

/**
 * Envia o novo e-mail unificado de Boas-vindas + Primeira Fatura (Assinatura)
 */
export async function sendBoasVindasSubscriptionEmail(
  clientEmail: string, 
  clientName: string, 
  valor: string | number, 
  vencimento: string, 
  linkPagamento: string,
  customSubject?: string
) {
  try {
    const subject = customSubject || `Bem-vindo ao Hub Symples - Seu plano está pronto!`;

    // @ts-ignore
    const data = await ((await mailer()).emails.send as any)({
      from: FROM_EMAIL,
      to: [clientEmail],
      reply_to: REPLY_TO_EMAIL,
      subject: subject,
      template: {
        id: TEMPLATE_IDS.BOAS_VINDAS_SUBSCRIPTION,
        variables: {
          nome_do_cliente: clientName,
          valor: String(valor),
          vencimento: vencimento,
          link_pagamento: linkPagamento
        },
      },
    });
    console.log(`Email Boas Vindas (Assinatura) enviado! ID: ${(data as any).id || (data as any).data?.id}`);
    return data;
  } catch (error) {
    console.error('Erro ao enviar email Boas Vindas Subscription:', error);
    throw error;
  }
}

/**
 * Envia o novo e-mail unificado de Boas-vindas + Link de Pagamento Avulso
 */
export async function sendBoasVindasLinkEmail(
  clientEmail: string, 
  clientName: string, 
  valor: string | number, 
  vencimento: string, 
  linkPagamento: string,
  customSubject?: string
) {
  try {
    const subject = customSubject || `Sua Fatura - Hub Symples`;

    // @ts-ignore
    const data = await ((await mailer()).emails.send as any)({
      from: FROM_EMAIL,
      to: [clientEmail],
      reply_to: REPLY_TO_EMAIL,
      subject: subject,
      template: {
        id: TEMPLATE_IDS.BOAS_VINDAS_LINK,
        variables: {
          nome_do_cliente: clientName,
          valor: String(valor),
          vencimento: vencimento,
          link_pagamento: linkPagamento
        },
      },
    });
    console.log(`Email Boas Vindas (Link) enviado! ID: ${(data as any).id || (data as any).data?.id}`);
    return data;
  } catch (error) {
    console.error('Erro ao enviar email Boas Vindas Link:', error);
    throw error;
  }
}

export async function sendFaturaEmitidaEmail(
  clientEmail: string, 
  clientName: string, 
  valor: string | number, 
  vencimento: string, 
  linkPagamento: string, 
  descricao: string,
  customSubject?: string
) {
  try {
    if (TEMPLATE_IDS.FATURA_EMITIDA.includes('placeholder')) {
      console.warn('AVISO: Template ID de Fatura Emitida não configurado.');
    }

    const subject = customSubject || 'Nova Fatura Emitida - Hub Symples';

    // @ts-ignore
    const data = await ((await mailer()).emails.send as any)({
      from: FROM_EMAIL,
      to: [clientEmail],
      reply_to: REPLY_TO_EMAIL,
      subject: subject,
      template: {
        id: TEMPLATE_IDS.FATURA_EMITIDA,
        variables: {
          nome_do_cliente: clientName,
          valor_fatura: String(valor),
          data_vencimento: vencimento,
          descricao_fatura: descricao,
          link_pagamento: linkPagamento
        },
      },
    });
    console.log(`Email Fatura Emitida enviado com sucesso! Assunto: ${subject}, ID: ${(data as any).id || (data as any).data?.id}`);
    return data;
  } catch (error) {
    console.error('Erro ao enviar email Fatura Emitida:', error);
    throw error;
  }
}

export async function sendPagamentoRecebidoEmail(
  clientEmail: string, 
  clientName: string, 
  valor: string | number, 
  dataPagamento: string, 
  descricao: string,
  customSubject?: string
) {
  try {
    if (TEMPLATE_IDS.PAGAMENTO_RECEBIDO.includes('placeholder')) {
      console.warn('AVISO: Template ID de Pagamento Recebido não configurado.');
    }

    const subject = customSubject || 'Pagamento Confirmado - Hub Symples';

    // @ts-ignore
    const data = await ((await mailer()).emails.send as any)({
      from: FROM_EMAIL,
      to: [clientEmail],
      reply_to: REPLY_TO_EMAIL,
      subject: subject,
      template: {
        id: TEMPLATE_IDS.PAGAMENTO_RECEBIDO,
        variables: {
          nome_do_cliente: clientName,
          valor_pago: String(valor),
          data_pagamento: dataPagamento,
          descricao_fatura: descricao
        },
      },
    });
    console.log(`Email Pagamento Confirmado enviado com sucesso! Assunto: ${subject}, ID: ${(data as any).id || (data as any).data?.id}`);
    return data;
  } catch (error) {
    console.error('Erro ao enviar email Pagamento Recebido:', error);
    throw error;
  }
}

export async function sendFaturaVencimentoEmail(
  clientEmail: string, 
  clientName: string, 
  valor: string | number, 
  vencimento: string, 
  linkPagamento: string, 
  descricao: string,
  customSubject?: string
) {
  try {
    if (TEMPLATE_IDS.AVISO_VENCIMENTO.includes('placeholder')) {
      console.warn('AVISO: Template ID de Aviso de Vencimento não configurado.');
    }

    const subject = customSubject || 'Aviso de Vencimento - Hub Symples';

    // @ts-ignore
    const data = await ((await mailer()).emails.send as any)({
      from: FROM_EMAIL,
      to: [clientEmail],
      reply_to: REPLY_TO_EMAIL,
      subject: subject,
      template: {
        id: TEMPLATE_IDS.AVISO_VENCIMENTO,
        variables: {
          nome_do_cliente: clientName,
          valor_fatura: String(valor),
          data_vencimento: vencimento,
          descricao_fatura: descricao,
          link_pagamento: linkPagamento
        },
      },
    });
    console.log(`Email Fatura Vencimento enviado com sucesso! Assunto: ${subject}, ID: ${(data as any).id || (data as any).data?.id}`);
    return data;
  } catch (error) {
    console.error('Erro ao enviar email Fatura Vencimento:', error);
    throw error;
  }
}
