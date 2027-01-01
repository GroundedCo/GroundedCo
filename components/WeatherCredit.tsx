import { isWeatherOn } from '@/lib/weather/current'

/** MET Norway's forecasts are free to use with a credit, so it is there only while the website follows the weather. */
export default async function WeatherCredit() {
  if (!(await isWeatherOn())) return null
  return (
    <p className="mt-4 text-center font-sans text-xs text-forest/75">
      The weather on this site is based on data from{' '}
      <a href="https://api.met.no/" target="_blank" rel="noopener" className="underline underline-offset-4 hover:text-forest">MET Norway</a>,{' '}
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener license" className="underline underline-offset-4 hover:text-forest">CC BY 4.0</a>
    </p>
  )
}
