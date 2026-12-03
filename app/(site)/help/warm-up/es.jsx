import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import LinkApp from "@/components/LinkApp";
import { BACKOFF, FIRST_SEND, SENDER_WARMUP, getSharedDomain } from "@/lib/config";
import { getFirstSendSteps } from "@/lib/first-send";
import { getHelpHref } from "@/lib/help";
import { createLocaleFormat } from "@/lib/i18n/locale";

// New contacts of a few list sizes, and the steps they go in, as in page.js.
const EXAMPLE_LISTS = [1_000, 10_000, 50_000];

export default function WarmupEs() {
	const { formatNumber, formatPercent } = createLocaleFormat("es");
	const days = (count) => `${formatNumber(count)} ${count === 1 ? "día" : "días"}`;
	const hours = (count) => `${formatNumber(count)} ${count === 1 ? "hora" : "horas"}`;
	const minutes = (count) => `${formatNumber(count)} ${count === 1 ? "minuto" : "minutos"}`;
	const sharedDomain = getSharedDomain();
	const [firstStep, secondStep] = FIRST_SEND.steps;

	return (
		<ArticleHelp slug="warm-up">
			<h2 id="why">Por qué un envío no siempre sale de golpe</h2>
			<p>
				Gmail, Yahoo y Outlook deciden qué llega a la bandeja de entrada según lo que han visto de cada remitente: cuántos de sus
				emails rebotan, cuánta gente los marca como spam y lo rápido que crece su volumen. Biplamail envía de forma que tu newsletter
				les caiga bien, para que tus emails lleguen a la bandeja de entrada.
			</p>
			<p>
				La mayoría de números salen de golpe. Dos casos van algo más despacio, y el paso de envío te lo dice antes de enviar: los
				contactos nuevos y los lectores de Gmail de un dominio nuevo.
			</p>

			<h2 id="steps">Contactos nuevos por tandas</h2>
			<p>
				La primera vez que escribes a contactos que nunca han recibido un email tuyo, como una lista que acabas de importar, reciben
				el número por tandas, con {minutes(FIRST_SEND.waitMinutes)} entre una y otra: primero el {formatPercent(firstStep.share)}{" "}
				de ellos, luego otro {formatPercent(secondStep.share)} y después el resto. Cada tanda sale solo si las anteriores tienen
				pocos rebotes y quejas de spam. La mayoría de rebotes vuelven en minutos, así que una lista con direcciones malas se detiene
				tras unos cientos de emails, antes de dañar tu reputación de envío.
			</p>
			<table>
				<thead>
					<tr>
						<th>Contactos nuevos</th>
						<th>Tandas</th>
					</tr>
				</thead>
				<tbody>
					{EXAMPLE_LISTS.map((contacts) => (
						<tr key={contacts}>
							<td>{formatNumber(contacts)}</td>
							<td>{getFirstSendSteps(contacts).map(formatNumber).join(", luego ")}</td>
						</tr>
					))}
				</tbody>
			</table>
			<p>
				Con {formatNumber(firstStep.min)} contactos nuevos o menos, todos lo reciben de golpe.{" "}
				<Link href={getHelpHref("sending", "first-send")}>Primeros envíos por tandas</Link>
			</p>

			<h2 id="new-domain">Un dominio nuevo y Gmail</h2>
			<p>
				Gmail desconfía de los primeros emails de un dominio que no conoce, y retiene los que llegan demasiado rápido. Por eso, el
				primer día de un dominio nuevo, Biplamail envía el número a sus primeros {formatNumber(SENDER_WARMUP.gmailFirstDay)} lectores
				de Gmail, y los demás lo reciben al día siguiente. Los lectores de otras bandejas de entrada lo reciben enseguida.
			</p>
			<p>Un dominio es nuevo cuando es:</p>
			<ul>
				{sharedDomain && (
					<li>
						la dirección que Biplamail da a tu newsletter, como <code>tu-newsletter.{sharedDomain}</code>, en su primer día de
						envíos;
					</li>
				)}
				<li>
					un dominio propio, en su primer día, salvo que su registro muestre que tiene más de {days(SENDER_WARMUP.newDomainDays)}.
				</li>
			</ul>
			<p>
				Un dominio propio más antiguo, como uno con el que ya envías newsletters, no se retiene: todos reciben el número enseguida.{" "}
				<LinkApp href="/domains">Añade tu dominio</LinkApp>
			</p>

			<h2 id="gmail">Cuando Gmail pide ir más despacio</h2>
			<p>
				A veces Gmail sigue viendo raros los emails de un dominio. Entonces los retiene y pide al remitente que vaya más despacio.
				Seguir enviando lo empeoraría, así que Biplamail pausa los envíos de ese dominio durante {hours(BACKOFF.hours)} y te avisa por
				email. Después siguen solos: Gmail recibe la mitad de los emails que el dominio le envió el día anterior, repartidos a lo
				largo del día, y el doble cada día siguiente, durante {days(BACKOFF.days)}. Reanudar antes, o pasar a otro dominio, también
				espera esas horas.
			</p>
			<p>
				Si sigue pasando, probablemente los contactos no esperaban tus emails: comprueba de dónde salieron antes de volver a enviar.{" "}
				<Link href={getHelpHref("deliverability")}>Rebotes, quejas y pausas</Link>
			</p>

			<h2 id="dashboard">Dónde lo ves</h2>
			<p>
				Solo cuando un envío no va a salir de golpe, el dashboard muestra un recuadro con una parte por cada motivo: las tandas con
				sus cifras, cuántos lectores de Gmail lo reciben hoy y cuántos al día siguiente, y por qué.
			</p>
			<ul>
				<li>El paso de envío lo muestra antes de que envíes o programes un número.</li>
				<li>
					La página de una <LinkApp href="/campaigns">campaña</LinkApp> lo muestra mientras sale el número: la tanda en la que va y
					cuándo sale la siguiente, y cuándo lo reciben los lectores de Gmail. Una campaña que Gmail pausó dice cuándo vuelve a
					empezar.
				</li>
			</ul>
		</ArticleHelp>
	);
}
