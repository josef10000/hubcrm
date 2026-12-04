import React from 'react';
import { useNexusStore } from '@store/useNexusStore';
import { format, subMonths, eachDayOfInterval, startOfMonth, endOfMonth, isSameDay, subDays, getDay, addDays, getMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const getTimestampMs = (timestamp: any): number => {
  if (!timestamp) return Date.now();
  if (typeof timestamp === 'number') return timestamp;
  if (timestamp instanceof Date) return timestamp.getTime();
  if (typeof timestamp.toDate === 'function') return timestamp.toDate().getTime();
  if (timestamp.seconds !== undefined) return timestamp.seconds * 1000;
  const parsed = new Date(timestamp).getTime();
  return isNaN(parsed) ? Date.now() : parsed;
};


export function useNexusStatsData() {
  const { activityLogs, books, notes, bookAnimationMode, setBookAnimationMode } = useNexusStore();

  const cycleAnimationMode = () => {
    if (bookAnimationMode === 'realist_3d') {
      setBookAnimationMode('new');
    } else if (bookAnimationMode === 'new') {
      setBookAnimationMode('fixed_3d');
    } else if (bookAnimationMode === 'fixed_3d') {
      setBookAnimationMode('parallax_2.5d');
    } else if (bookAnimationMode === 'parallax_2.5d') {
      setBookAnimationMode('zoom');
    } else if (bookAnimationMode === 'zoom') {
      setBookAnimationMode('none');
    } else {
      setBookAnimationMode('realist_3d');
    }
  };

  const getAnimationLabel = (mode: string) => {
    switch (mode) {
      case 'realist_3d': return '3D Realista (Lombada)';
      case 'new': return '3D Interativo (Mouse)';
      case 'fixed_3d': return '3D Fixo (Um Lado)';
      case 'parallax_2.5d': return '2.5D Clássico (Glass Parallax)';
      case 'zoom': return 'Zoom Clássico (Plano)';
      case 'none': return 'Sem Animação (Estático)';
      default: return '3D Realista (Lombada)';
    }
  };

  const getAnimationIcon = (mode: string) => {
    switch (mode) {
      case 'realist_3d': return 'ph-book-open text-orange-400';
      case 'new': return 'ph-cube-transparent text-primary-400';
      case 'fixed_3d': return 'ph-cube text-emerald-400';
      case 'parallax_2.5d': return 'ph-sparkles text-amber-400';
      case 'zoom': return 'ph-arrow-square-out text-blue-400';
      case 'none': return 'ph-selection text-gray-500';
      default: return 'ph-book-open';
    }
  };

  // 1. Streak de Sabedoria (Dias seguidos)
  const streak = React.useMemo(() => {
    if (activityLogs.length === 0) return 0;

    // Pega todas as datas únicas com atividade
    const activityDays = [...new Set(activityLogs.map(log =>
      format(getTimestampMs(log.timestamp), 'yyyy-MM-dd')
    ))].sort().reverse();

    const today = format(new Date(), 'yyyy-MM-dd');
    const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');

    // Se não leu hoje nem ontem, o streak quebrou
    if (activityDays[0] !== today && activityDays[0] !== yesterday) return 0;

    let currentStreak = 0;
    const [year, month, day] = activityDays[0].split('-').map(Number);
    let checkDate = new Date(year, month - 1, day);

    for (let i = 0; i < activityDays.length; i++) {
      const expectedDate = format(subDays(checkDate, i), 'yyyy-MM-dd');
      if (activityDays[i] === expectedDate) {
        currentStreak++;
      } else {
        break;
      }
    }
    return currentStreak;
  }, [activityLogs]);

  // 2. Heatmap de Calendário GitHub-style (Últimos 12 meses) — Fonte de dados híbrida
  const [hoveredDay, setHoveredDay] = React.useState<{ date: Date; pages: number; notes: number; x: number; y: number } | null>(null);

  const calendarData = React.useMemo(() => {
    const today = new Date();
    const yearAgo = subDays(today, 364);
    const days = eachDayOfInterval({ start: yearAgo, end: today });

    // Fonte híbrida: activityLogs + fallback de notas updatedAt
    const notesByDay = new Map<string, number>();
    notes.forEach(n => {
      if (n.updatedAt) {
        const key = format(getTimestampMs(n.updatedAt), 'yyyy-MM-dd');
        notesByDay.set(key, (notesByDay.get(key) || 0) + 1);
      }
    });

    const dayData = days.map(day => {
      const key = format(day, 'yyyy-MM-dd');
      const dayLogs = activityLogs.filter(log => isSameDay(getTimestampMs(log.timestamp), day));
      const pagesFromLogs = dayLogs.reduce((acc, log) => acc + (log.pagesRead || 0), 0);
      const notesFromLogs = dayLogs.filter(log => log.type === 'note').length;

      // Fallback: notas editadas/criadas nesse dia
      const notesFromStore = notesByDay.get(key) || 0;
      const totalNotes = Math.max(notesFromLogs, notesFromStore);

      const totalIntensity = pagesFromLogs + (totalNotes * 5);

      return {
        date: day,
        dayOfWeek: getDay(day),
        intensity: totalIntensity === 0 ? 0 : Math.min(Math.ceil(totalIntensity / 5), 4),
        pages: pagesFromLogs,
        notes: totalNotes
      };
    });

    // Organizar em semanas (colunas) para layout GitHub
    const weeks: typeof dayData[] = [];
    let currentWeek: typeof dayData = [];

    // Preencher dias vazios no início da primeira semana (antes do yearAgo)
    const firstDayOfWeek = getDay(yearAgo); // 0=Dom, 6=Sáb
    for (let i = 0; i < firstDayOfWeek; i++) {
      currentWeek.push({ date: addDays(yearAgo, -(firstDayOfWeek - i)), dayOfWeek: i, intensity: -1, pages: 0, notes: 0 });
    }

    dayData.forEach(d => {
      currentWeek.push(d);
      if (d.dayOfWeek === 6) { // Sábado = fim da semana
        weeks.push(currentWeek);
        currentWeek = [];
      }
    });
    if (currentWeek.length > 0) weeks.push(currentWeek);

    return { weeks, dayData };
  }, [activityLogs, notes]);

  // Resumo do mês atual
  const monthSummary = React.useMemo(() => {
    const now = new Date();
    const mStart = startOfMonth(now);
    const mEnd = endOfMonth(now);
    const monthDays = calendarData.dayData.filter(d => d.date >= mStart && d.date <= mEnd);

    const totalPages = monthDays.reduce((acc, d) => acc + d.pages, 0);
    const totalNotes = monthDays.reduce((acc, d) => acc + d.notes, 0);
    const activeDays = monthDays.filter(d => d.intensity > 0).length;
    const bestDay = monthDays.reduce((best, d) => d.pages > best.pages ? d : best, { pages: 0, date: now, notes: 0, intensity: 0, dayOfWeek: 0 });

    return { totalPages, totalNotes, activeDays, bestDay };
  }, [calendarData]);

  // Labels dos meses para o eixo superior
  const monthLabels = React.useMemo(() => {
    const labels: { label: string; weekIndex: number }[] = [];
    let lastMonth = -1;
    calendarData.weeks.forEach((week, wi) => {
      const firstValidDay = week.find(d => d.intensity >= 0);
      if (firstValidDay) {
        const m = getMonth(firstValidDay.date);
        if (m !== lastMonth) {
          labels.push({ label: format(firstValidDay.date, 'MMM', { locale: ptBR }), weekIndex: wi });
          lastMonth = m;
        }
      }
    });
    return labels;
  }, [calendarData]);

  // 3. Radar de Tópicos (Baseado em páginas lidas por categoria)
  const radarData = React.useMemo(() => {
    const categories: Record<string, number> = {};
    books.forEach(book => {
      const cat = book.category || 'Geral';
      const pages = book.currentPage || 0;
      categories[cat] = (categories[cat] || 0) + pages;
    });

    const values = Object.values(categories);
    const max = values.length > 0 ? Math.max(...values) : 100;

    return Object.entries(categories).map(([name, value]) => ({
      subject: name,
      A: value,
      fullMark: max
    }));
  }, [books]);

  // 4. Volume Mensal (Últimos 6 meses)
  const volumeData = React.useMemo(() => {
    const months = Array.from({ length: 6 }).map((_, i) => subMonths(new Date(), 5 - i));

    return months.map(month => {
      const monthStart = startOfMonth(month);
      const monthEnd = endOfMonth(month);

      const monthLogs = activityLogs.filter(log => {
        const ms = getTimestampMs(log.timestamp);
        return ms >= monthStart.getTime() && ms <= monthEnd.getTime();
      });

      const pages = monthLogs.reduce((acc, log) => acc + (log.pagesRead || 0), 0);
      const notesCount = monthLogs.filter(log => log.type === 'note').length;

      return {
        name: format(month, 'MMM', { locale: ptBR }),
        pages,
        notes: notesCount
      };
    });
  }, [activityLogs]);

  // 5. Ranking de Retenção (Insights por 100 Páginas)
  const retentionRanking = React.useMemo(() => {
    return books
      .map(book => {
        // Notas criadas especificamente vinculadas a este livro via logs
        const bookActivityNotes = activityLogs.filter(log =>
          log.type === 'note' && log.bookId === book.id
        ).length;

        // Fallback: notas que mencionam o título no conteúdo
        const mentionNotes = notes.filter(n =>
          n.content.toLowerCase().includes(book.title.toLowerCase()) ||
          n.title.toLowerCase().includes(book.title.toLowerCase())
        ).length;

        const totalInsights = Math.max(bookActivityNotes, mentionNotes);
        const pagesRead = book.currentPage || 0;

        // Retenção = Notas por 100 páginas lidas
        const retention = pagesRead > 0 ? (totalInsights / pagesRead) * 100 : 0;

        return {
          title: book.title,
          retention: Math.round(retention * 10) / 10,
          notes: totalInsights,
          pages: pagesRead,
          id: book.id
        };
      })
      .filter(b => b.pages > 0)
      .sort((a, b) => b.retention - a.retention)
      .slice(0, 5);
  }, [books, notes, activityLogs]);

  // 6. Ritmo de Leitura + Consistência (Últimos 30 dias)
  const readingRhythm = React.useMemo(() => {
    const today = new Date();
    const thirtyDaysAgo = subDays(today, 29);
    const last30 = eachDayOfInterval({ start: thirtyDaysAgo, end: today });

    let totalPages = 0;
    let activeDays = 0;

    last30.forEach(day => {
      const dayLogs = activityLogs.filter(log => isSameDay(getTimestampMs(log.timestamp), day));
      const pages = dayLogs.reduce((acc, log) => acc + (log.pagesRead || 0), 0);
      const hasNotes = notes.some(n => n.updatedAt && isSameDay(getTimestampMs(n.updatedAt), day));

      totalPages += pages;
      if (pages > 0 || dayLogs.length > 0 || hasNotes) activeDays++;
    });

    const avgPerDay = activeDays > 0 ? Math.round((totalPages / activeDays) * 10) / 10 : 0;
    const consistencyPercent = Math.round((activeDays / 30) * 100);

    return { avgPerDay, activeDays, consistencyPercent };
  }, [activityLogs, notes]);

  return {
    activityLogs, books, notes, bookAnimationMode, setBookAnimationMode,
    cycleAnimationMode, getAnimationLabel, getAnimationIcon, streak, hoveredDay, setHoveredDay,
    calendarData, monthSummary, monthLabels, radarData, volumeData, retentionRanking, readingRhythm,
  };
}
