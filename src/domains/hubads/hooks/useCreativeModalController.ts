import React, { useEffect, useState } from 'react';
import { uploadToCloudinary } from '@/lib/cloudinary';
import { useDialog } from '@auth';
import type { CreativeEntity } from '../entities/creative.entity';
import type { CreativeModalProps } from '../components/creativeModalTypes';
import type { CreativeModalTab } from '../components/creativeModalTypes';

export function useCreativeModalController({ isOpen, onClose, onSave, onDelete, creative, defaultOrigin = 'own', products = [] }: CreativeModalProps) {
  const { confirm } = useDialog();
  const [activeTab, setActiveTab] = useState<CreativeModalTab>('creative');
  const [loading, setLoading] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'image' | 'video' | 'carousel' | 'text' | 'reference'>('image');
  const [category, setCategory] = useState<'headline' | 'copy' | 'visual' | 'cta' | 'landing_page' | 'full_ad'>('full_ad');
  const [platform, setPlatform] = useState<string[]>([]);
  const [status, setStatus] = useState<'draft' | 'approved' | 'active' | 'paused' | 'archived'>('draft');
  const [origin, setOrigin] = useState<'own' | 'competitor' | 'inspiration'>('own');
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [mediaInput, setMediaInput] = useState('');
  const [headline, setHeadline] = useState('');
  const [copyText, setCopyText] = useState('');
  const [ctaText, setCtaText] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [campaignName, setCampaignName] = useState('');
  const [productId, setProductId] = useState('');
  const [productName, setProductName] = useState('');
  const [productType, setProductType] = useState<'own' | 'affiliate' | 'unlinked'>('unlinked');
  const [niche, setNiche] = useState('');
  const [audienceGender, setAudienceGender] = useState('');
  const [market, setMarket] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');

  // Performance states
  const [investment, setInvestment] = useState(0);
  const [impressions, setImpressions] = useState(0);
  const [clicks, setClicks] = useState(0);
  const [conversions, setConversions] = useState(0);
  const [revenue, setRevenue] = useState(0);
  const [score, setScore] = useState<'success' | 'average' | 'failure' | 'pending'>('pending');
  const [notes, setNotes] = useState('');

  // Sincroniza dados com o criativo passado (se houver) ao abrir o modal
  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setActiveTab('creative');
      if (creative) {
        setTitle(creative.title || '');
        setType(creative.type || 'image');
        setCategory(creative.category || 'full_ad');
        setPlatform(creative.platform || []);
        setStatus(creative.status || 'draft');
        setOrigin(creative.origin || 'own');
        setMediaUrls(creative.mediaUrls || []);
        setMediaInput('');
        setHeadline(creative.headline || '');
        setCopyText(creative.copyText || '');
        setCtaText(creative.ctaText || '');
        setTagsInput(creative.tags ? creative.tags.join(', ') : '');
        setCampaignName(creative.campaignName || '');
        setProductId(creative.productId || '');
        setProductName(creative.productName || '');
        setProductType(creative.productType || 'unlinked');
        setNiche(creative.niche || '');
        setAudienceGender(creative.audienceGender || '');
        setMarket(creative.market || '');
        setSourceUrl(creative.sourceUrl || '');
        setInvestment(creative.investment || 0);
        setImpressions(creative.impressions || 0);
        setClicks(creative.clicks || 0);
        setConversions(creative.conversions || 0);
        setRevenue(creative.revenue || 0);
        setScore(creative.score || 'pending');
        setNotes(creative.notes || '');
      } else {
        // Reset form
        setTitle('');
        setType('image');
        setCategory('full_ad');
        setPlatform([]);
        setStatus('draft');
        setOrigin(defaultOrigin);
        setMediaUrls([]);
        setMediaInput('');
        setHeadline('');
        setCopyText('');
        setCtaText('');
        setTagsInput('');
        setCampaignName('');
        setProductId('');
        setProductName('');
        setProductType(defaultOrigin === 'own' ? 'own' : 'unlinked');
        setNiche('');
        setAudienceGender('');
        setMarket('');
        setSourceUrl('');
        setInvestment(0);
        setImpressions(0);
        setClicks(0);
        setConversions(0);
        setRevenue(0);
        setScore('pending');
        setNotes('');
      }
    }
  }, [isOpen, creative, defaultOrigin]);

  useEffect(() => {
    if (origin !== 'own' && activeTab === 'performance') setActiveTab('campaign');
  }, [origin, activeTab]);

  return {
    confirm,
    activeTab,
    setActiveTab,
    loading,
    setLoading,
    uploadingMedia,
    setUploadingMedia,
    errorMsg,
    setErrorMsg,
    title,
    setTitle,
    type,
    setType,
    category,
    setCategory,
    platform,
    setPlatform,
    status,
    setStatus,
    origin,
    setOrigin,
    mediaUrls,
    setMediaUrls,
    mediaInput,
    setMediaInput,
    headline,
    setHeadline,
    copyText,
    setCopyText,
    ctaText,
    setCtaText,
    tagsInput,
    setTagsInput,
    campaignName,
    setCampaignName,
    productId,
    setProductId,
    productName,
    setProductName,
    productType,
    setProductType,
    niche,
    setNiche,
    audienceGender,
    setAudienceGender,
    market,
    setMarket,
    sourceUrl,
    setSourceUrl,
    investment,
    setInvestment,
    impressions,
    setImpressions,
    clicks,
    setClicks,
    conversions,
    setConversions,
    revenue,
    setRevenue,
    score,
    setScore,
    notes,
    setNotes
  };
}
