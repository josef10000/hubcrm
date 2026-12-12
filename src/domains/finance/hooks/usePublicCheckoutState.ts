import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import type { Offer } from '@/types';

interface PublicCheckoutStateParams {
  effectiveOrgId: string | undefined;
  requestedOfferId: string | null;
  searchParams: URLSearchParams;
}

export function usePublicCheckoutState({ effectiveOrgId, requestedOfferId, searchParams }: PublicCheckoutStateParams) {
  const [loading, setLoading] = useState(true);
  const [ownerSettings, setOwnerSettings] = useState<{
    companyName?: string;
    logoUrl?: string;
    checkoutTitle?: string;
    checkoutDescription?: string;
  } | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const checkoutAttempt = useRef<string | null>(null);
  const [reviewingPayment, setReviewingPayment] = useState(false);
  const [accessLookup, setAccessLookup] = useState<{ orgId: string; clientId: string; paymentId: string; token: string } | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Forma de Pagamento Transparente
  const [paymentMethod, setPaymentMethod] = useState<'PIX' | 'CREDIT_CARD' | 'BOLETO'>('PIX');

  // Dados do Cliente Comprador
  const [clientData, setClientData] = useState({
    name: '',
    email: '',
    whatsapp: '',
    cpfCnpj: '',
    billingCycle: 'MONTHLY',
    offerId: ''
  });

  // Dados do Cartão de Crédito
  const [cardData, setCardData] = useState({
    holderName: '',
    number: '',
    expiryMonth: '',
    expiryYear: '',
    ccv: '',
    installments: 1
  });
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  // Resultados de Pagamento Transparente
  const [pixResult, setPixResult] = useState<{ encodedImage: string; payload: string } | null>(null);
  const [boletoResult, setBoletoResult] = useState<{ identificationField: string; bankSlipUrl: string } | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);
  const [copiedBoleto, setCopiedBoleto] = useState(false);
  const [paymentLookup, setPaymentLookup] = useState<{ orgId: string; clientId: string; paymentId: string; token: string } | null>(null);

  // Estado de Order Bumps selecionados
  const [selectedBumpIds, setSelectedBumpIds] = useState<string[]>([]);

  useEffect(() => {
    document.documentElement.classList.add('dark');
    const controller = new AbortController();
    setLoading(true);
    setLoadError(false);

    const fetchData = async () => {
      if (!effectiveOrgId) {
        setLoading(false);
        return;
      }
      try {
        const response = await fetch(`/api/public_checkout_metadata?orgId=${encodeURIComponent(effectiveOrgId)}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Falha ao carregar os dados públicos do checkout');
        const metadata = await response.json() as { settings?: typeof ownerSettings; offers?: Offer[] };
        setOwnerSettings(metadata.settings || null);

        const sorted = (metadata.offers || []).sort((a, b) => (a.order || 0) - (b.order || 0) || a.price - b.price);
        setOffers(sorted);

        const targetOffer = requestedOfferId
          ? sorted.find(offer => offer.id === requestedOfferId)
          : sorted[0];
        setClientData(prev => ({ ...prev, offerId: targetOffer?.id ?? '' }));
        setSelectedBumpIds([]);
      } catch {
        if (!controller.signal.aborted) setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void fetchData();
    return () => controller.abort();
  }, [effectiveOrgId, requestedOfferId]);

  useEffect(() => {
    if (!paymentLookup || paymentSuccess) return;
    const controller = new AbortController();
    let nextCheck: ReturnType<typeof setTimeout>;
    const deadline = Date.now() + 15 * 60_000;

    async function checkPayment() {
      try {
        const response = await fetch('/api/checkout_handler?action=checkout_status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(paymentLookup),
          signal: controller.signal,
        });
        if (response.status === 400 || response.status === 403) return;
        if (response.ok) {
          const data = await response.json();
          if (['RECEIVED', 'CONFIRMED', 'PAID'].includes(data.status)) {
            setPaymentSuccess(true);
            toast.success('Pagamento confirmado com sucesso!');
            return;
          }
        }
      } catch {
        // A próxima consulta pode recuperar uma falha de conexão.
      }
      if (!controller.signal.aborted && Date.now() < deadline) {
        nextCheck = setTimeout(checkPayment, 10_000);
      }
    }

    nextCheck = setTimeout(checkPayment, 5_000);
    return () => {
      controller.abort();
      clearTimeout(nextCheck);
    };
  }, [paymentLookup, paymentSuccess]);

  const activeOffer = offers.find(offer => offer.id === clientData.offerId);
  const checkoutAttemptKey = effectiveOrgId && activeOffer?.id
    ? `hubcheckout:card:${effectiveOrgId}:${activeOffer.id}` : null;

  useEffect(() => {
    checkoutAttempt.current = null;
    setReviewingPayment(false);
    setPaymentLookup(null);
    setAccessLookup(null);
    setPaymentSuccess(false);
    setPixResult(null);
    setBoletoResult(null);
    setPaymentAmount(null);
    setPaymentMethod('PIX');
    if (!checkoutAttemptKey) return;
    try {
      const saved = window.sessionStorage.getItem(checkoutAttemptKey);
      if (!saved) return;
      const { id, bumpIds, billingCycle, method } = JSON.parse(saved);
      if (typeof id !== 'string') return;
      checkoutAttempt.current = id;
      setReviewingPayment(true);
      setPaymentMethod(method === 'PIX' || method === 'BOLETO' ? method : 'CREDIT_CARD');
      if (Array.isArray(bumpIds)) setSelectedBumpIds(bumpIds.filter(id => typeof id === 'string'));
      setClientData(previous => ({ ...previous, billingCycle: billingCycle === 'YEARLY' ? 'YEARLY' : 'MONTHLY' }));
    } catch {
      // Only an opaque attempt ID and cart selection are kept in browser storage.
    }
  }, [checkoutAttemptKey]);

  const logoToDisplay = activeOffer?.logoUrl || ownerSettings?.logoUrl || "/hub-central-dark.svg";
  const customAccentColor = activeOffer?.accentColor || '#f97316';

  const toggleBump = (bumpId: string) => {
    if (reviewingPayment || submitting || paymentLookup) return;
    setSelectedBumpIds(prev =>
      prev.includes(bumpId) ? prev.filter(id => id !== bumpId) : [...prev, bumpId]
    );
  };

  const calculateTotal = () => {
    if (!activeOffer) return 0;
    let total = activeOffer.price || 0;
    if (activeOffer.orderBumps && activeOffer.orderBumps.length > 0) {
      activeOffer.orderBumps.forEach(bump => {
        if (selectedBumpIds.includes(bump.id)) {
          total += bump.price || 0;
        }
      });
    }
    return total;
  };

  const totalPrice = calculateTotal();

  const handleCopyPix = () => {
    if (!pixResult?.payload) return;
    navigator.clipboard.writeText(pixResult.payload);
    setCopiedPix(true);
    toast.success('Chave PIX Copia e Cola copiada para a área de transferência!');
    setTimeout(() => setCopiedPix(false), 3000);
  };

  const handleCopyBoleto = () => {
    if (!boletoResult?.identificationField) return;
    navigator.clipboard.writeText(boletoResult.identificationField);
    setCopiedBoleto(true);
    toast.success('Linha digitável do boleto copiada!');
    setTimeout(() => setCopiedBoleto(false), 3000);
  };

  const handleProcessPayment = async (e: FormEvent) => {
    e.preventDefault();
    if (!effectiveOrgId || !activeOffer || submitLock.current || paymentLookup) return;

    if (!clientData.name?.trim() || !clientData.email?.trim() || !clientData.whatsapp?.trim() || !clientData.cpfCnpj?.trim()) {
      toast.error('Por favor, preencha todos os dados pessoais obrigatórios.');
      return;
    }

    const isCard = paymentMethod === 'CREDIT_CARD';
    if (isCard && !reviewingPayment) {
      if (!cardData.number || !cardData.holderName || !cardData.expiryMonth || !cardData.expiryYear || !cardData.ccv) {
        toast.error('Preencha todos os dados do cartão de crédito.');
        return;
      }
    }

    submitLock.current = true;
    setSubmitting(true);
    try {
      if (!checkoutAttempt.current && checkoutAttemptKey) {
        const id = window.crypto.randomUUID();
        // Commit the key before sending so a refresh can recover the same purchase.
        window.sessionStorage.setItem(checkoutAttemptKey, JSON.stringify({
          id, method: paymentMethod, bumpIds: selectedBumpIds, billingCycle: clientData.billingCycle,
        }));
        checkoutAttempt.current = id;
      }
      const response = await fetch('/api/public_checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgId: effectiveOrgId,
          clientData: {
            ...clientData,
            offerId: activeOffer.id,
            name: clientData.name,
            email: clientData.email,
            whatsapp: clientData.whatsapp,
            cpfCnpj: clientData.cpfCnpj,
            billingCycle: clientData.billingCycle
          },
          attribution: {
            visitorId: searchParams.get('hc_consent') === '1' ? searchParams.get('hc_vid') || '' : '',
            sessionId: searchParams.get('hc_consent') === '1' ? searchParams.get('hc_sid') || '' : '',
            journeySiteId: searchParams.get('hc_consent') === '1' ? searchParams.get('hc_site') || '' : '',
            utmSource: searchParams.get('utm_source') || '',
            utmMedium: searchParams.get('utm_medium') || '',
            utmCampaign: searchParams.get('utm_campaign') || '',
            utmContent: searchParams.get('utm_content') || '',
            utmTerm: searchParams.get('utm_term') || '',
            fbclid: searchParams.get('fbclid') || '',
            gclid: searchParams.get('gclid') || '',
            referrer: document.referrer || '',
            landingPage: window.location.pathname,
          },
          selectedBumpIds,
          paymentMethod,
          attemptId: checkoutAttempt.current,
          creditCard: isCard && !reviewingPayment ? {
            holderName: cardData.holderName,
            number: cardData.number.replace(/\D/g, ''),
            expiryMonth: cardData.expiryMonth,
            expiryYear: cardData.expiryYear,
            ccv: cardData.ccv
          } : undefined
        })
      });

      const result = await response.json();
      if (!response.ok) {
        if (isCard && ['CARD_REJECTED', 'CARD_NOT_STARTED'].includes(result.code)) {
          setReviewingPayment(false);
          toast.error(result.error);
          return;
        }
        throw new Error(result.error || 'Erro ao processar pagamento');
      }

      if (typeof result.amount === 'number') setPaymentAmount(result.amount);

      if (effectiveOrgId && result.paymentId && result.clientId && result.accessToken) {
        setAccessLookup({ orgId: effectiveOrgId, paymentId: result.paymentId, clientId: result.clientId, token: result.accessToken });
      }
      if (effectiveOrgId && result.paymentId && result.clientId && result.statusToken) {
        setPaymentLookup({ orgId: effectiveOrgId, paymentId: result.paymentId, clientId: result.clientId, token: result.statusToken });
      }

      if (['CONFIRMED', 'RECEIVED', 'PAID'].includes(result.paymentStatus)) {
        setPaymentSuccess(true);
        toast.success('Pagamento confirmado!');
      } else if (paymentMethod === 'PIX' && result.pixData) {
        setPixResult(result.pixData);
        toast.success('QR Code e Chave PIX gerados com sucesso!');
      } else if (isCard) {
        setReviewingPayment(true);
      } else if (paymentMethod === 'BOLETO' && result.boletoData) {
        setBoletoResult(result.boletoData);
        toast.success('Boleto bancário gerado!');
      } else if (result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
      } else {
        setPaymentLookup(null);
        throw new Error('Cobrança registrada. Verifique novamente para consultar os dados de pagamento.');
      }

    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : '';
      if (checkoutAttempt.current) {
        setReviewingPayment(true);
        toast.error(message || 'Verifique a mesma tentativa antes de fazer outro pagamento.');
      } else {
        toast.error('Não foi possível guardar a tentativa neste navegador. Nenhum pagamento foi enviado.');
      }
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  return {
    loading,
    setLoading,
    ownerSettings,
    setOwnerSettings,
    offers,
    setOffers,
    loadError,
    setLoadError,
    paymentAmount,
    setPaymentAmount,
    submitting,
    setSubmitting,
    submitLock,
    checkoutAttempt,
    reviewingPayment,
    setReviewingPayment,
    paymentSuccess,
    accessLookup,
    setPaymentSuccess,
    paymentMethod,
    setPaymentMethod,
    clientData,
    setClientData,
    cardData,
    setCardData,
    isCardFlipped,
    setIsCardFlipped,
    pixResult,
    setPixResult,
    boletoResult,
    setBoletoResult,
    copiedPix,
    setCopiedPix,
    copiedBoleto,
    setCopiedBoleto,
    paymentLookup,
    setPaymentLookup,
    selectedBumpIds,
    setSelectedBumpIds,
    activeOffer,
    checkoutAttemptKey,
    logoToDisplay,
    customAccentColor,
    toggleBump,
    calculateTotal,
    totalPrice,
    handleCopyPix,
    handleCopyBoleto,
    handleProcessPayment
  };
}
