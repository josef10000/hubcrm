import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';

interface InvoiceInfo {
  paymentId: string;
  value: number;
  dueDate: string;
  description: string;
  billingType: string;
  clientName: string;
  status: string;
  allowedMethods: string[];
}

interface CheckoutPayStateParams {
  orgId: string | undefined;
  clientId: string | undefined;
  paymentId: string | undefined;
  token: string;
}

export function useCheckoutPayState({ orgId, clientId, paymentId, token }: CheckoutPayStateParams) {
  const [loading, setLoading] = useState(true);
  const [invoice, setInvoice] = useState<InvoiceInfo | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<'PIX' | 'CREDIT_CARD' | 'BOLETO' | null>(null);

  // Pix state
  const [pixData, setPixData] = useState<{ encodedImage: string; payload: string; expirationDate: string } | null>(null);
  const [pixLoading, setPixLoading] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);

  // Boleto state
  const [boletoData, setBoletoData] = useState<{ identificationField: string; barCode: string; bankSlipUrl: string } | null>(null);
  const [boletoLoading, setBoletoLoading] = useState(false);
  const [copiedBoleto, setCopiedBoleto] = useState(false);

  // Card state
  const [cardData, setCardData] = useState({
    holderName: '',
    number: '',
    expiryMonth: '',
    expiryYear: '',
    ccv: '',
    name: '',
    email: '',
    cpfCnpj: '',
    postalCode: '',
    addressNumber: '',
    phone: ''
  });
  const [cardSubmitting, setCardSubmitting] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Polling interval ref
  const pollingInterval = useRef<NodeJS.Timeout | null>(null);

  // Fetch invoice info
  useEffect(() => {
    // Force dark mode context
    document.documentElement.classList.add('dark');

    const fetchInfo = async () => {
      if (!orgId || !clientId || !paymentId || !token) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`/api/checkout/info?orgId=${orgId}&clientId=${clientId}&paymentId=${paymentId}&token=${token}`);
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || 'Erro ao carregar dados da fatura');
        }
        const data: InvoiceInfo = await res.json();
        setInvoice(data);

        // Auto select first allowed method
        if (data.allowedMethods && data.allowedMethods.length > 0) {
          const firstMethod = data.allowedMethods[0] as 'PIX' | 'CREDIT_CARD' | 'BOLETO';
          setSelectedMethod(firstMethod);
        }

        // Se já estiver pago, vai direto para tela de sucesso
        if (data.status === 'RECEIVED' || data.status === 'CONFIRMED') {
          setPaymentSuccess(true);
        }
      } catch (err: any) {
        console.error(err);
        toast.error(err.message || 'Falha ao buscar fatura.');
      } finally {
        setLoading(false);
      }
    };

    fetchInfo();
  }, [orgId, clientId, paymentId, token]);

  // Polling for payment status (Pix or standard checks)
  useEffect(() => {
    if (paymentSuccess || loading || !invoice) return;

    // Start polling every 5 seconds
    pollingInterval.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/checkout/info?orgId=${orgId}&clientId=${clientId}&paymentId=${invoice.paymentId}&token=${token}`);
        if (res.ok) {
          const data = await res.json();
          if (data.status === 'RECEIVED' || data.status === 'CONFIRMED') {
            setPaymentSuccess(true);
            toast.success('Pagamento confirmado com sucesso!');
            if (pollingInterval.current) clearInterval(pollingInterval.current);
          }
        }
      } catch (err) {
        console.error('Error polling payment status:', err);
      }
    }, 5000);

    return () => {
      if (pollingInterval.current) clearInterval(pollingInterval.current);
    };
  }, [paymentSuccess, loading, invoice, orgId, clientId, token]);

  // Load Pix data when PIX method is selected
  useEffect(() => {
    if (selectedMethod !== 'PIX' || pixData || !invoice || paymentSuccess) return;

    const loadPix = async () => {
      setPixLoading(true);
      try {
        const res = await fetch(`/api/checkout/pix?orgId=${orgId}&clientId=${clientId}&paymentId=${invoice.paymentId}&token=${token}`);
        if (!res.ok) throw new Error('Erro ao gerar PIX');
        const data = await res.json();
        setPixData(data);
      } catch (err) {
        toast.error('Erro ao gerar QR Code do PIX. Tente novamente.');
      } finally {
        setPixLoading(false);
      }
    };

    loadPix();
  }, [selectedMethod, invoice, pixData, paymentSuccess, orgId, clientId, token]);

  // Load Boleto data when BOLETO method is selected
  useEffect(() => {
    if (selectedMethod !== 'BOLETO' || boletoData || !invoice || paymentSuccess) return;

    const loadBoleto = async () => {
      setBoletoLoading(true);
      try {
        const res = await fetch(`/api/checkout/boleto?orgId=${orgId}&clientId=${clientId}&paymentId=${invoice.paymentId}&token=${token}`);
        if (!res.ok) throw new Error('Erro ao buscar boleto');
        const data = await res.json();
        setBoletoData(data);
      } catch (err) {
        toast.error('Erro ao carregar dados do Boleto.');
      } finally {
        setBoletoLoading(false);
      }
    };

    loadBoleto();
  }, [selectedMethod, invoice, boletoData, paymentSuccess, orgId, clientId, token]);

  const copyToClipboard = (text: string, type: 'pix' | 'boleto') => {
    navigator.clipboard.writeText(text);
    if (type === 'pix') {
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2000);
    } else {
      setCopiedBoleto(true);
      setTimeout(() => setCopiedBoleto(false), 2000);
    }
    toast.success('Código copiado para a área de transferência!');
  };

  const handleCardSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!invoice) return;

    // Basic Validation
    if (!cardData.holderName || !cardData.number || !cardData.expiryMonth || !cardData.expiryYear || !cardData.ccv) {
      toast.error('Preencha os dados do cartão.');
      return;
    }
    if (!cardData.name || !cardData.email || !cardData.cpfCnpj || !cardData.postalCode || !cardData.phone) {
      toast.error('Preencha os dados do titular do cartão.');
      return;
    }

    setCardSubmitting(true);
    try {
      const res = await fetch('/api/checkout/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId,
          clientId,
          paymentId: invoice.paymentId,
          token,
          creditCard: {
            holderName: cardData.holderName,
            number: cardData.number.replace(/\s+/g, ''),
            expiryMonth: cardData.expiryMonth,
            expiryYear: cardData.expiryYear,
            ccv: cardData.ccv
          },
          creditCardHolderInfo: {
            name: cardData.name,
            email: cardData.email,
            cpfCnpj: cardData.cpfCnpj.replace(/\D/g, ''),
            postalCode: cardData.postalCode.replace(/\D/g, ''),
            addressNumber: cardData.addressNumber || 'S/N',
            phone: cardData.phone.replace(/\D/g, '')
          }
        })
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Erro ao processar pagamento por cartão.');
      }

      if (result.success) {
        setPaymentSuccess(true);
        toast.success('Pagamento autorizado e confirmado!');
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Houve um erro ao processar o cartão.');
    } finally {
      setCardSubmitting(false);
    }
  };

  // Helper formatting for credit card inputs
  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length > 0) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  return {
    loading,
    setLoading,
    invoice,
    setInvoice,
    selectedMethod,
    setSelectedMethod,
    pixData,
    setPixData,
    pixLoading,
    setPixLoading,
    copiedPix,
    setCopiedPix,
    boletoData,
    setBoletoData,
    boletoLoading,
    setBoletoLoading,
    copiedBoleto,
    setCopiedBoleto,
    cardData,
    setCardData,
    cardSubmitting,
    setCardSubmitting,
    paymentSuccess,
    setPaymentSuccess,
    pollingInterval,
    copyToClipboard,
    handleCardSubmit,
    formatCardNumber
  };
}
