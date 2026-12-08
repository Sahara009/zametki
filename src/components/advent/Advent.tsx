import { isSeason } from "@/lib/advent";
import AdventCabinet from "./AdventCabinet";

/**
 * Сезонная секция. На сервере решаем, показывать ли её вообще (страница обновляется раз в 10 минут),
 * в браузере календарь ещё раз сверяет дату сам — на статичной сборке (GitHub Pages) это главное.
 */
export default function Advent() {
  return <AdventCabinet serverSeason={isSeason()} />;
}
