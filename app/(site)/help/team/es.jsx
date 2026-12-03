import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import LinkApp from "@/components/LinkApp";
import { isCloud } from "@/lib/config";
import { getHelpHref } from "@/lib/help";
import { INVITATION_DAYS, MAX_TEAM_MEMBERS } from "@/lib/team-rules";

export default function TeamEs() {
	return (
		<ArticleHelp slug="team">
			<h2 id="invite">Invitar a alguien</h2>
			<p>
				Abre la newsletter, luego su <LinkApp href="/newsletters/team">página Equipo</LinkApp> desde Ajustes, y haz clic en Invitar:
				su nombre, la dirección a la que va la invitación y su rol, administrador o miembro. Recibe un email con un enlace que sirve
				durante {INVITATION_DAYS} días. Abre el inicio de sesión de Biplamail con su dirección ya escrita: el código que Biplamail le
				envía por email le hace entrar y abre la newsletter, con lo que permita su rol. Quien es nuevo en Biplamail recibe una cuenta
				con el nombre que escribiste, que puede cambiar en su página Cuenta.
			</p>
			<p>
				Se une con la dirección a la que invitaste, a la que llega el código: otra dirección es otra cuenta de Biplamail, que no ve
				la newsletter. Si ya tiene la sesión iniciada con otra, cambia a la buena desde la página de la invitación.
			</p>
			<p>
				Cada newsletter tiene su propio equipo, de {MAX_TEAM_MEMBERS} personas como mucho, entre invitadas y unidas. Solo tú, el
				propietario de la cuenta, invitas a gente, cambias su rol y la quitas.
				{isCloud() ? " Para invitar necesitas un plan; las personas a las que invitas no lo necesitan." : ""}
				{!isCloud() && " En un servidor propio, además tienen que estar en su ALLOWED_EMAILS para iniciar sesión."}
			</p>

			<h2 id="roles">Qué puede hacer cada rol</h2>
			<ul>
				<li>
					<strong>Los administradores</strong> lo hacen todo en la newsletter: escribir, enviar y programar sus números, cuidar sus
					contactos y segmentos, importarlos, exportarlos y eliminarlos, y cambiar sus ajustes. La facturación, los dominios de
					envío, las claves de API, el equipo y el email de resumen de la newsletter siguen siendo cosa tuya.
				</li>
				<li>
					<strong>Los miembros</strong> escriben y editan borradores, envían{" "}
					<Link href={getHelpHref("writing", "preview")}>pruebas</Link> al equipo de la newsletter, ven los informes, y añaden,
					importan, editan y etiquetan contactos. No envían ni programan números, no cambian los ajustes ni exportan o eliminan
					contactos. Cuando un administrador programa un número, sale tal como lo dejaron.
				</li>
			</ul>

			<h2 id="shared">Trabajar en una newsletter compartida</h2>
			<p>
				El menú de newsletters, arriba en la barra lateral, muestra las newsletters que comparten contigo en Compartidas contigo,
				con tu rol en cada una. Elige una para trabajar en ella; tu propia cuenta, con sus newsletters, su facturación y sus claves
				de API, se queda como está. Los miembros del equipo trabajan desde el dashboard: las claves de API y los asistentes de IA
				conectados solo llegan a las newsletters de su propia cuenta.{" "}
				<Link href={getHelpHref("api-and-ai")}>API y asistentes de IA</Link>
			</p>

			<h2 id="together">Escribir un borrador juntos</h2>
			<p>
				En cuanto alguien se une al equipo de una newsletter, sus borradores en <LinkApp href="/campaigns">Campañas</LinkApp>{" "}
				muestran quién más está en ellos: su foto arriba, su puntero con su nombre y una línea de su color junto al párrafo o el
				campo en el que escribe.
			</p>
			<p>
				Lo que guardas tú y lo que guardan los demás nunca se pisa. Si alguien ha guardado desde la última vez que guardaste tú,
				Biplamail trae sus cambios a tu borrador, párrafo a párrafo, y guarda los de los dos: cada uno sigue escribiendo donde está.
				Si los dos cambiáis el mismo párrafo, se queda lo último que se escribió. Deshacer deshace tus cambios, no los suyos. Una
				newsletter sin equipo guarda como siempre.
			</p>

			<h2 id="change">Cambiar un rol o quitar a alguien</h2>
			<p>
				En la <LinkApp href="/newsletters/team">página Equipo</LinkApp>, elige otro rol junto a su nombre, o quítalo desde su menú:
				pierde el acceso en su siguiente clic, y los borradores y contactos que añadió se quedan. Una invitación pendiente se puede
				volver a enviar, con un enlace nuevo, o cancelar de la misma forma.
			</p>
		</ArticleHelp>
	);
}
