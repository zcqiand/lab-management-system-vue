// Vue 组合式入口：模板直接消费 reactive ref 驱动的 t()/locale。
import { computed, onMounted, type ComputedRef } from "vue";
import { getLocale, initLocale, setLocale, t, type Locale } from "./index";

export interface I18n {
  locale: ComputedRef<Locale>;
  setLocale: (next: Locale) => void;
  t: typeof t;
}

export function useI18n(): I18n {
  onMounted(() => {
    initLocale();
  });
  const locale = computed<Locale>(() => getLocale());
  return { locale, setLocale, t };
}
