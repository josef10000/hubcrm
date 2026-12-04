import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { NavigateFunction } from 'react-router-dom';
import { funnelService } from '@/services/funnelService';
import type { FunnelBlueprint, VSLScriptBlock, VSLBlockType, VSLBlueprintData } from '@/types';
import { VSL_BLOCK_DEFINITIONS, DEFAULT_VSL_BLOCKS } from '../constants/vslPageTemplates';
import { toast } from 'sonner';

interface VslEditorParams { id: string | undefined; isNew: boolean; orgId: string | undefined; navigate: NavigateFunction }

export function useVSLStudioEditorController({ id, isNew, orgId, navigate }: VslEditorParams) {
  const [blueprint, setBlueprint] = useState<FunnelBlueprint | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Modal de Confirmação para Salvar Rascunho ao Sair
  const [showExitModal, setShowExitModal] = useState(false);
  const [discarding, setDiscarding] = useState(false);

  // Parâmetros de Copy & Minutagem
  const [targetWPM, setTargetWPM] = useState<number>(140);
  const [blocks, setBlocks] = useState<VSLScriptBlock[]>(DEFAULT_VSL_BLOCKS);

  // Teleprompter Integrado
  const [isTeleprompterOpen, setIsTeleprompterOpen] = useState(false);
  const [teleprompterPlaying, setTeleprompterPlaying] = useState(false);
  const [teleprompterSpeed, setTeleprompterSpeed] = useState(2);
  const [teleprompterFontSize, setTeleprompterFontSize] = useState(36);
  const teleprompterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (orgId && id) {
      loadVSL();
    }
  }, [orgId, id]);

  const loadVSL = async () => {
    if (!orgId || !id) return;
    setLoading(true);
    try {
      const data = await funnelService.getFunnel(orgId, id);
      if (data) {
        setBlueprint(data);
        if (data.vslData?.blocks && data.vslData.blocks.length > 0) {
          setBlocks(data.vslData.blocks);
          setTargetWPM(data.vslData.targetWPM || 140);
        }
      } else {
        toast.error('Roteiro de VSL não encontrado.');
        navigate('/funnels');
      }
    } catch (err) {
      console.error('Erro ao carregar VSL:', err);
      toast.error('Erro ao carregar roteiro.');
    } finally {
      setLoading(false);
    }
  };

  // Contagem de palavras e cálculo de tempo dinâmico
  const countWords = (text: string): number => {
    return text.trim() ? text.trim().split(/\s+/).length : 0;
  };

  const calculatedBlocks = useMemo(() => {
    let cumulativeSeconds = 0;
    return blocks.map(block => {
      const words = countWords(block.scriptText);
      const durationSeconds = Math.round((words / targetWPM) * 60);
      const startTime = cumulativeSeconds;
      cumulativeSeconds += durationSeconds;
      return {
        ...block,
        wordCount: words,
        targetDurationSeconds: durationSeconds,
        startTimeSeconds: startTime,
        endTimeSeconds: cumulativeSeconds
      };
    });
  }, [blocks, targetWPM]);

  const totalWords = useMemo(() => {
    return calculatedBlocks.reduce((acc, b) => acc + (b.wordCount || 0), 0);
  }, [calculatedBlocks]);

  const totalDurationSeconds = useMemo(() => {
    return Math.round((totalWords / targetWPM) * 60);
  }, [totalWords, targetWPM]);

  const pitchPointBlock = useMemo(() => {
    return calculatedBlocks.find(b => b.isPitchPoint);
  }, [calculatedBlocks]);

  const formatSecondsToMinutes = (totalSec: number) => {
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    return `${min}m ${sec < 10 ? '0' : ''}${sec}s`;
  };

  const handleUpdateBlockText = (blockId: string, text: string) => {
    setIsDirty(true);
    setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, scriptText: text } : b));
  };

  const handleUpdateBlockTitle = (blockId: string, title: string) => {
    setIsDirty(true);
    setBlocks(prev => prev.map(b => b.id === blockId ? { ...b, title } : b));
  };

  const handleTogglePitchPoint = (blockId: string) => {
    setIsDirty(true);
    setBlocks(prev => prev.map(b => ({
      ...b,
      isPitchPoint: b.id === blockId ? !b.isPitchPoint : false
    })));
  };

  const handleMoveBlock = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === blocks.length - 1) return;

    setIsDirty(true);
    const newBlocks = [...blocks];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = newBlocks[index];
    newBlocks[index] = newBlocks[targetIndex];
    newBlocks[targetIndex] = temp;
    setBlocks(newBlocks);
  };

  const handleDeleteBlock = (blockId: string) => {
    if (blocks.length <= 1) {
      toast.error('O roteiro deve ter pelo menos um bloco.');
      return;
    }
    setIsDirty(true);
    setBlocks(prev => prev.filter(b => b.id !== blockId));
  };

  const handleAddBlock = (type: VSLBlockType) => {
    setIsDirty(true);
    const def = VSL_BLOCK_DEFINITIONS[type];
    const newBlock: VSLScriptBlock = {
      id: `vsl-blk-${Date.now()}`,
      type,
      title: def ? def.title : 'Novo Bloco de Copy',
      scriptText: '',
      bulletPoints: def ? [...def.defaultBulletPoints] : []
    };
    setBlocks(prev => [...prev, newBlock]);
    toast.success(`Bloco adicionado: ${newBlock.title}`);
  };

  const handleSave = async (andExit = false) => {
    if (!orgId || !id || !blueprint) return;
    setSaving(true);
    try {
      const vslData: VSLBlueprintData = {
        targetWPM,
        totalWords,
        estimatedDurationSeconds: totalDurationSeconds,
        pitchDelaySeconds: pitchPointBlock?.startTimeSeconds || 0,
        blocks
      };

      await funnelService.updateFunnel(orgId, id, {
        ...blueprint,
        vslData
      });
      setIsDirty(false);
      toast.success('Roteiro de VSL salvo com sucesso!');
      if (andExit) {
        navigate('/funnels');
      }
    } catch (err) {
      console.error('Erro ao salvar VSL:', err);
      toast.error('Erro ao salvar roteiro.');
    } finally {
      setSaving(false);
    }
  };

  const handleBackNavigation = () => {
    if (isDirty || isNew) {
      setShowExitModal(true);
    } else {
      navigate('/funnels');
    }
  };

  const handleDiscardAndExit = async () => {
    setDiscarding(true);
    try {
      if (isNew && orgId && id) {
        await funnelService.deleteFunnel(orgId, id);
        toast.info('Rascunho não salvo foi descartado.');
      }
      navigate('/funnels');
    } catch (err) {
      console.error('Erro ao descartar rascunho:', err);
      navigate('/funnels');
    } finally {
      setDiscarding(false);
    }
  };

  // Compilação das instruções / Briefing formatado
  const generateInstructionsText = () => {
    let doc = `# DOSSIÊ DE GRAVAÇÃO & ROTEIRO DE VSL: ${blueprint?.title || 'VSL de Alta Conversão'}\n`;
    doc += `Data de Geração: ${new Date().toLocaleDateString('pt-BR')}\n`;
    doc += `Duração Estimada: ${formatSecondsToMinutes(totalDurationSeconds)} (${totalWords} palavras a ${targetWPM} WPM)\n`;
    if (pitchPointBlock) {
      doc += `PONTO DE DELAY DO BOTÃO DE CHECKOUT: ${formatSecondsToMinutes(pitchPointBlock.startTimeSeconds)} (${pitchPointBlock.startTimeSeconds} segundos)\n`;
    }
    doc += `\n=================================================================\n`;
    doc += `ESTRUTURA DA NARRATIVA PASSO A PASSO:\n`;
    doc += `=================================================================\n\n`;

    calculatedBlocks.forEach((b, idx) => {
      doc += `--- [PARTE ${idx + 1}: ${b.title}] ---\n`;
      doc += `⏰ Minutagem: ${formatSecondsToMinutes(b.startTimeSeconds)} até ${formatSecondsToMinutes(b.endTimeSeconds)} (~${b.wordCount} palavras)\n`;
      if (b.isPitchPoint) {
        doc += `🔥 [PONTO DO PITCH / LIBERAÇÃO DO BOTÃO NO PLAYER]\n`;
      }
      doc += `\nSCRIPT NARRADO:\n"${b.scriptText}"\n\n`;
      if (b.bulletPoints && b.bulletPoints.length > 0) {
        doc += `Argumentos-Chave:\n`;
        b.bulletPoints.forEach(pt => doc += `  • ${pt}\n`);
        doc += `\n`;
      }
    });

    return doc;
  };

  const handleCopyInstructions = () => {
    const text = generateInstructionsText();
    navigator.clipboard.writeText(text);
    toast.success('Instruções completas da VSL copiadas para a área de transferência!');
  };

  const handleExportText = () => {
    const content = generateInstructionsText();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${blueprint?.title || 'Roteiro_VSL'}.txt`;
    link.click();
    toast.success('Roteiro exportado com sucesso!');
  };

  // Efeito do Teleprompter
  useEffect(() => {
    let animationFrame: number;
    const scrollTeleprompter = () => {
      if (teleprompterPlaying && teleprompterRef.current) {
        teleprompterRef.current.scrollTop += teleprompterSpeed;
        animationFrame = requestAnimationFrame(scrollTeleprompter);
      }
    };

    if (teleprompterPlaying) {
      animationFrame = requestAnimationFrame(scrollTeleprompter);
    }
    return () => cancelAnimationFrame(animationFrame);
  }, [teleprompterPlaying, teleprompterSpeed]);

  return {
    blueprint,
    setBlueprint,
    loading,
    setLoading,
    saving,
    setSaving,
    isDirty,
    setIsDirty,
    showExitModal,
    setShowExitModal,
    discarding,
    setDiscarding,
    targetWPM,
    setTargetWPM,
    blocks,
    setBlocks,
    isTeleprompterOpen,
    setIsTeleprompterOpen,
    teleprompterPlaying,
    setTeleprompterPlaying,
    teleprompterSpeed,
    setTeleprompterSpeed,
    teleprompterFontSize,
    setTeleprompterFontSize,
    teleprompterRef,
    loadVSL,
    countWords,
    calculatedBlocks,
    totalWords,
    totalDurationSeconds,
    pitchPointBlock,
    formatSecondsToMinutes,
    handleUpdateBlockText,
    handleUpdateBlockTitle,
    handleTogglePitchPoint,
    handleMoveBlock,
    handleDeleteBlock,
    handleAddBlock,
    handleSave,
    handleBackNavigation,
    handleDiscardAndExit,
    generateInstructionsText,
    handleCopyInstructions,
    handleExportText
  };
}
