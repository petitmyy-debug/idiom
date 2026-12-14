import type { DailyCount } from '../types/student';

/** 학습자별 설정이 없을 때 사용하는 하루 학습량 기본값. */
export const DEFAULT_DAILY_COUNT: DailyCount = { 사자성어: 1, 속담: 1 };

/** 유형이 사자성어/속담이 아닌 학습자의 기본 하루 학습량. */
export const DEFAULT_HANJA_DAILY_COUNT: DailyCount = { 한자: 2, 한자어휘: 1 };
