import { expect, it } from 'vitest';
import { formatToBrasiliaTime, formatLocalDateStr, formatDuration, getMonthOptions } from './attendanceFormatting';
it('formats historical timestamps in Brasilia independently of host timezone',()=>{ const time=Date.UTC(2026,10,30,21,5,9); expect(formatToBrasiliaTime(time,'HH:mm:ss')).toBe('18:05:09'); expect(formatToBrasiliaTime(time,'dd/MM/yyyy')).toBe('30/11/2026'); });
it('preserves historical date-only and duration formatting',()=>{ expect(formatLocalDateStr('2026-11-30')).toBe('30/11/2026'); expect(formatLocalDateStr('invalid')).toBe('invalid'); expect(formatDuration(3661000)).toBe('01h 01m 01s'); expect(getMonthOptions()).toHaveLength(12); });
