import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import LinkApp from "@/components/LinkApp";
import { REASSESS_AFTER_APPROVAL_DAYS } from "@/lib/account-assessment-rules";
import { BLOCKED_PLAN_DAYS } from "@/lib/account-state";
import { SIGNUPS_PER_KEY, TRIAL_CONTACTS } from "@/lib/actions/contacts";
import { LIMITS, PROBATION, PROBATION_RAMP, REVIEW_SIGNUP_EMAILS } from "@/lib/config";
import { getHelpHref } from "@/lib/help";
import { createLocaleFormat } from "@/lib/i18n/locale";
import { PLANS, YEARLY_MONTHS } from "@/lib/plans";
import { SIGNUP_FORM_RATE_LIMITS } from "@/lib/signup-form";

export default function PlansEs() {
	const { formatNumber, formatPercent, formatUsd } = createLocaleFormat("es");
	const largest = PLANS.at(-1);

	return (
		<ArticleHelp slug="plans">
			<h2 id="plans">Planes</h2>
			<p>
				Cada plan da un número de emails al mes y un número de suscriptores. Un plan anual cuesta lo que {YEARLY_MONTHS} meses y da los
				mismos emails cada mes. En <Link href="/pricing">Precios</Link> tienes los detalles.
			</p>
			<table>
				<thead>
					<tr>
						<th>Plan</th>
						<th>Emails al mes</th>
						<th>Suscriptores</th>
						<th>Al mes</th>
					</tr>
				</thead>
				<tbody>
					{PLANS.map(({ id, name, emailsPerMonth, subscribers, monthlyPrice }) => (
						<tr key={id}>
							<td>{name}</td>
							<td>{formatNumber(emailsPerMonth)}</td>
							<td>{formatNumber(subscribers)}</td>
							<td>{formatUsd(monthlyPrice)}</td>
						</tr>
					))}
				</tbody>
			</table>
			<p>
				¿Envías más de {formatNumber(largest.emailsPerMonth)} emails al mes? Escríbenos por el chat y te damos un precio. No hay
				prueba gratuita.
			</p>

			<h2 id="emails">Qué cuenta como email</h2>
			<p>
				Cada email que Biplamail envía por ti: números, emails de última oportunidad, emails de prueba y emails de bienvenida y de
				confirmación. Un número enviado a {formatNumber(1000)} suscriptores son {formatNumber(1000)} emails. La cuenta vuelve a
				empezar cada mes, el día en que empezó tu plan. La <LinkApp href="/billing">página de facturación</LinkApp> y el{" "}
				<LinkApp href="/">resumen</LinkApp> muestran cuántos has usado.
			</p>

			<h2 id="subscribers">Qué cuenta como suscriptor</h2>
			<p>
				Un contacto activo: alguien que recibe tus números, en cualquiera de tus newsletters. Quien aún no ha confirmado, los
				contactos inactivos y los que se dieron de baja, rebotaron o se quejaron de spam siguen en tu lista y no cuentan.
			</p>

			<h2 id="limits">Al llegar al límite</h2>
			<ul>
				<li>Las altas siguen funcionando, y los emails de confirmación siguen saliendo.</li>
				<li>
					Un envío o un email de prueba que necesita más emails de los que te quedan este mes espera hasta que mejores tu plan o
					empiece tu siguiente mes.
				</li>
				<li>
					Cuando se acaban los emails del mes, también se pausan los emails de bienvenida, y quien se apunta mientras tanto no
					recibe uno después.
				</li>
				<li>Con más contactos activos de los que permite tu plan, los envíos esperan hasta que lo mejores.</li>
			</ul>

			<h2 id="signup-limits">Límites de altas</h2>
			<p>
				Para que un script o una clave de API filtrada no puedan llenar de emails las bandejas de desconocidos, las altas tienen
				límites que crecen con tu plan. Pasado el límite de emails de alta de una newsletter, quien se suscribe no recibe email de
				bienvenida ni de confirmación hasta que el ritmo baja. Pasados los demás, las altas nuevas se rechazan durante un rato: las
				altas por API cuentan por cada <LinkApp href="/api-keys">clave de API</LinkApp>, y por toda la cuenta con los asistentes de
				IA y los contactos añadidos a mano, y las altas por formulario llegan desde el{" "}
				<LinkApp href="/newsletters/form">formulario para tu web</LinkApp> de una newsletter. Te llega un email cuando se alcanza
				uno.
			</p>
			<table>
				<thead>
					<tr>
						<th>Plan</th>
						<th>Emails de alta cada 10 minutos</th>
						<th>Altas por API a la hora</th>
						<th>Altas por formulario cada 10 minutos</th>
					</tr>
				</thead>
				<tbody>
					{PLANS.map(({ id, name, signupScale }) => (
						<tr key={id}>
							<td>{name}</td>
							<td>{formatNumber(LIMITS.welcomeEmailsPer10Minutes * signupScale)}</td>
							<td>{formatNumber(SIGNUPS_PER_KEY.limit * signupScale)}</td>
							<td>{formatNumber(SIGNUP_FORM_RATE_LIMITS.perNewsletter.limit * signupScale)}</td>
						</tr>
					))}
				</tbody>
			</table>

			<h2 id="without-a-plan">Sin plan</h2>
			<p>
				Puedes configurar tu newsletter, escribir y previsualizar borradores, subir imágenes y añadir {TRIAL_CONTACTS.limit}{" "}
				contactos al día a mano. Enviar, los emails de prueba, importar, exportar, tu propio dominio, las claves de API y los
				asistentes de IA necesitan un plan, igual que tu web y su formulario de alta, que se ponen en línea con tu plan.
			</p>

			<h2 id="review">Revisión de cuentas nuevas</h2>
			<p>
				Los emails de todos los clientes comparten la reputación de envío de Biplamail, así que revisamos cada cuenta nueva antes de
				que salga su primera campaña. Mientras tanto puedes configurar tu newsletter, escribir,
				importar tus contactos y enviar emails de prueba, y las altas reciben sus emails de bienvenida y de confirmación, hasta{" "}
				{formatNumber(REVIEW_SIGNUP_EMAILS.welcome)} y {formatNumber(REVIEW_SIGNUP_EMAILS.confirmation)} al día. Te llega un email
				cuando se decide.
			</p>
			<p>
				Cuando llega tu primera importación, una revisión automática lee lo que Biplamail ha medido de tu cuenta, como el tipo de
				direcciones de tu lista y si tu web responde, nunca las direcciones en sí, junto con la descripción de tu newsletter y tu
				primer número. Puede aprobar tu cuenta con tope diario, o no aprobarla cuando las señales de una lista recogida sin
				consentimiento son claras. Todo lo que no está claro lo decide una persona. Si después, con el tope diario o en los{" "}
				{REASSESS_AFTER_APPROVAL_DAYS} días siguientes a que se levante solo, importas una lista mucho más grande o con señales
				de riesgo, la revisión vuelve a mirar tu cuenta.
			</p>
			<ul>
				<li>Aprobada: tus campañas salen, hasta los límites de tu plan.</li>
				<li>
					Aprobada con tope diario: tus campañas salen, hasta {formatNumber(PROBATION.dailyRecipients)} emails de campaña cada{" "}
					{PROBATION.windowHours} horas mientras salen tus primeros envíos, contando los de bienvenida. Un envío más grande espera: envíalo a menos contactos, o
					más tarde. Cada campaña se valora {PROBATION_RAMP.judgeAfterHours} horas después de salir, cuando ya han llegado sus
					aperturas. Una sana, con pocos rebotes y abierta por al menos un {formatPercent(PROBATION_RAMP.healthy.openRate)}, duplica el
					tope, y después de {PROBATION_RAMP.approveAfter.healthySends}, con {formatNumber(PROBATION_RAMP.approveAfter.sent)} emails
					entre todas, tu cuenta queda aprobada. Una floja lo reduce a la mitad. Muchos rebotes, quejas de spam o rechazos de Gmail,
					o casi ninguna apertura, devuelven tu cuenta a revisión, y te llega un email que explica por qué.
				</li>
				<li>
					No aprobada: no se envía nada desde la cuenta, y el email dice por qué. Si crees que es un error, escríbenos por el chat.
					Si lo decidió la revisión automática, el email lo dice, y una persona la revisa si se lo pides.
				</li>
			</ul>

			<h2 id="change">Cambiar o cancelar</h2>
			<p>
				Cambia de plan desde la <LinkApp href="/billing">página de facturación</LinkApp> cuando quieras: Stripe te muestra lo que
				vas a pagar antes de confirmar, en dólares estadounidenses. La misma página abre el portal de Stripe para tu tarjeta, tus
				facturas y la cancelación.
			</p>
			<p>
				Cuando cancelas, tu plan sigue hasta el final del mes o el año que pagaste. Después se dejan de enviar emails, y tu
				newsletter, tus suscriptores y tus números se guardan para cuando vuelvas. Los meses y años a medias no se reembolsan. Si un
				pago falla, tu cuenta sigue funcionando mientras Stripe vuelve a intentar el cobro. Si el banco de tu tarjeta comunica que
				un pago no estaba autorizado, te lo devolvemos y terminamos el plan que pagaba.
			</p>
			<p>
				Mientras tu cuenta está bloqueada, tu plan no se cobra ni se puede cambiar, y termina si el bloqueo dura{" "}
				{BLOCKED_PLAN_DAYS} días. <Link href={getHelpHref("deliverability", "blocks")}>Cuándo se bloquea una cuenta</Link>
			</p>
			<p>
				Eliminar tu cuenta es un paso aparte. <Link href={getHelpHref("account", "delete")}>Tu cuenta</Link>
			</p>
		</ArticleHelp>
	);
}
