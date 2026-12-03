import { Fragment } from "react";
import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import FigureHelp from "@/components/FigureHelp";
import LinkApp from "@/components/LinkApp";
import { FIRST_SEND, isCloud } from "@/lib/config";
import { MAX_CONTACT_FIELDS } from "@/lib/contact-fields";
import { MAX_IMPORT_ROWS, MAX_IMPORT_ROWS_PER_REQUEST } from "@/lib/csv-import";
import { isSpamListEnabled } from "@/lib/domain-reputation";
import { getHelpHref } from "@/lib/help";
import { createLocaleFormat, createT } from "@/lib/i18n/locale";
import { siteExtensions } from "@/lib/site-extensions";

export default function ImportingContactsEs() {
	const { formatNumber } = createLocaleFormat("es");
	const t = createT("es", "contacts.dialogImportContacts");
	const guides = isCloud() ? siteExtensions.importGuides : [];

	return (
		<ArticleHelp slug="importing-contacts">
			<h2 id="export">Exporta desde tu plataforma actual</h2>
			<p>
				Substack, beehiiv, Mailchimp, Kit, Buttondown y la mayoría de plataformas exportan los suscriptores en un archivo CSV.
				Después, en la <LinkApp href="/contacts">página Contactos</LinkApp>, haz clic en Añadir contactos, elige Importar un CSV y
				selecciona el archivo, o suéltalo en cualquier parte de la página.
				{isCloud() && " Para importar necesitas un plan."}
			</p>
			{guides.length > 0 && (
				<p>
					La ventana de importación enlaza una guía para exportar tu lista desde{" "}
					{guides.map(({ brand, name, href }, index) => (
						<Fragment key={brand}>
							{index > 0 && (index === guides.length - 1 ? " y " : ", ")}
							<Link href={href}>{name}</Link>
						</Fragment>
					))}
					.
				</p>
			)}
			<p>
				Desde beehiiv: abre Settings y luego{" "}
				<a href="https://app.beehiiv.com/settings/publication/export_data" target="_blank" rel="noopener">
					Export data
				</a>
				, y en Export subscribers (full version) haz clic en Export all subscribers, para que vengan también los campos
				personalizados, las etiquetas y las estadísticas. beehiiv te envía el archivo por email; también está en Historical
				exports, en esa misma página, con un enlace Download. La versión rápida también sirve, pero solo trae el email y el estado.
			</p>

			<h2 id="columns">Qué lee la importación</h2>
			<ul>
				<li>
					<strong>Email</strong>: la única columna que necesita, con nombres como email, email address o subscriber.
				</li>
				<li>
					<strong>Estado</strong>: suscrito, dado de baja, rebotado o queja de spam, con las palabras de la plataforma. Un estado
					que no conoce, como unconfirmed, deja el contacto inactivo.
				</li>
				<li>
					<strong>Fecha de suscripción</strong>, para que tus contactos conserven el día en que se unieron.
				</li>
				<li>
					<strong>Tasas de apertura y de clics</strong>, cuando la plataforma las exporta: tus envíos llegan antes a los más
					activos, así que tus mejores lectores reciben primero tu primer número.
				</li>
				<li>
					<strong>Aperturas y clics</strong>: la última apertura y el último clic, y cuántos emails abrió cada persona y en
					cuántos hizo clic, cuando la exportación los trae (la completa de beehiiv sí). Los segmentos por aperturas y clics
					funcionan desde el primer día.
				</li>
			</ul>
			<h2 id="check">Revisa antes de importar</h2>
			<p>
				Cuando eliges el archivo, Biplamail muestra los primeros contactos tal como quedarán en tu lista (email, nombre, estado,
				etiquetas y campos), con el número de filas. Debajo, cada columna muestra algunos de sus valores y adónde van, en palabras
				sencillas: Email, Nombre, Estado, Fecha de suscripción, Etiquetas, uno de tus campos, un campo nuevo o No importar.
			</p>
			<FigureHelp
				src="/help/importing-contacts/check.webp"
				alt="La ventana de importación: los primeros contactos de un archivo de beehiiv tal como quedarán en la lista, y luego sus columnas."
				caption="Revisar un archivo antes de importarlo"
			/>
			<p>
				Las columnas que Biplamail ha reconocido aparecen plegadas en Reconocidas, y puedes seguir cambiándolas. En Para revisar
				están las columnas que van a un campo nuevo (cada campo personalizado, y de dónde vinieron los lectores: la fuente,
				el canal, la campaña y la URL de referencia de beehiiv, como texto, número o fecha según sus valores) y las que se quedan
				fuera, como los ids de la plataforma, planes, ingresos, contadores y dispositivos. El nombre sale de First Name,
				first_name o la primera palabra de una columna Name; las etiquetas, de Tags o Groups.
			</p>
			<p>
				Las etiquetas clasifican a las personas, tantas como quieras por persona: una columna de etiquetas puede llevar varias,
				separadas por comas. Un campo guarda un valor por persona, como una empresa. Etiquetar a todos añade etiquetas a todo el
				archivo, para encontrar luego a estos contactos. Una cuenta tiene como mucho {MAX_CONTACT_FIELDS} campos: a partir de ahí,
				el resto de columnas no se importan. La siguiente importación lleva solas las mismas columnas a tus campos.
			</p>
			<p>
				En los contactos que ya están en tu lista, el nombre y los campos del archivo sustituyen a los suyos, y las etiquetas se
				suman a las suyas. En lugar de los estados del archivo, puedes importar a todos como inactivos, para una lista antigua que
				prefieres despertar poco a poco: los contactos inactivos no reciben nada hasta que los marcas como activos.
			</p>

			<h2 id="background">Archivos grandes</h2>
			<p>
				Una importación se hace en segundo plano, hasta {formatNumber(MAX_IMPORT_ROWS)} filas. Cuando el archivo se ha enviado, en
				unos segundos, puedes cerrar la ventana y seguir trabajando: la <LinkApp href="/contacts">página Contactos</LinkApp>{" "}
				muestra cómo va, y luego lo que añadió, lo que ya estaba y lo que dejó fuera, y por qué. Un archivo pequeño entra al
				momento.
			</p>
			<p>
				La campana del dashboard te avisa cuando empieza una importación y luego de cómo ha ido, al terminar o si se detuvo, con
				un enlace a la página Contactos, aunque ya no estés en ella.{" "}
				<Link href={getHelpHref("notifications")}>Notificaciones</Link>
			</p>
			<p>
				Con la API o un asistente de IA, import_contacts acepta {formatNumber(MAX_IMPORT_ROWS_PER_REQUEST)} filas por llamada y responde al
				momento; get_import muestra el progreso y las cifras de la importación.
			</p>

			<h2 id="consent">Consentimiento</h2>
			<p>
				Antes de importar, marcas &ldquo;{t("consent")}&rdquo;. Importa solo a gente que se suscribió a tu newsletter: una lista
				comprada o extraída de webs trae rebotes y quejas de spam, que pausan tus envíos y pueden bloquear tu cuenta.
			</p>

			<h2 id="left-out">Qué deja fuera</h2>
			<p>La importación revisa cada dirección y deja fuera, con una cifra por cada motivo:</p>
			<ul>
				<li>las direcciones no válidas y los dominios mal escritos, como gmial.com;</li>
				<li>
					las trampas de spam, las direcciones genéricas como info@ o support@ y los buzones de usar y tirar, según una lista de
					miles de servicios de usar y tirar que se actualiza cada día;
				</li>
				{(isCloud() || isSpamListEnabled()) && <li>los dominios de spam conocidos, según la lista de StopForumSpam;</li>}
				<li>los duplicados del archivo, y las direcciones de dominios que no pueden recibir emails;</li>
				<li>quienes se dieron de baja, rebotaron o se quejaron de spam antes, aunque los hayas eliminado después;</li>
				<li>
					las direcciones que Biplamail sabe que no pueden recibir emails, porque rebotaron o cayeron en una trampa de spam con
					cualquier remitente.
				</li>
			</ul>
			<p>
				Los contactos que ya están en tu lista conservan su estado, salvo que el archivo traiga uno más estricto (dado de baja,
				rebotado o queja de spam), que es definitivo. Una importación nunca envía emails de bienvenida.
			</p>

			<h2 id="bring-back">Recuperar algunos</h2>
			<p>
				En la <LinkApp href="/contacts">página Contactos</LinkApp>, abre Excluidos en la importación para ver cada dirección que
				dejó fuera y por qué, y buscar entre ellas. Las direcciones genéricas y los buzones de usar y tirar se quedan fuera porque
				se quejan y rebotan más que las personales, lo que perjudica tu entregabilidad, pero hay gente que se suscribe con ellas,
				como una empresa con su info@. Haz clic en Recuperar junto a las que sabes que se suscribieron: cada una se añade con lo que
				traía su fila, como lo habría hecho la importación.
			</p>
			<FigureHelp
				src="/help/importing-contacts/left-out.webp"
				alt="Los excluidos de una importación en la página Contactos: la cifra de cada motivo, y luego direcciones genéricas y buzones de usar y tirar, cada una con Recuperar."
				caption="Lo que una importación dejó fuera"
			/>
			<p>
				Las demás se quedan fuera, porque tus emails no llegarían a alguien que los quiere: dominios mal escritos, trampas de spam
				y dominios de spam, dominios que no pueden recibir emails, y quienes se dieron de baja, rebotaron o se quejaron de spam
				antes. Las direcciones no válidas, los duplicados y las direcciones que Biplamail sabe que no pueden recibir emails solo se
				cuentan. Recuperar una la vuelve a revisar como al añadir un contacto, así que una dirección que no puede recibir emails, o
				que se dio de baja desde entonces, sigue fuera.
			</p>
			<p>
				La lista se guarda 7 días después de la importación, y la importación aparece en la página Contactos durante un día:
				importar otra vez el archivo la vuelve a mostrar, y los contactos que ya están en tu lista conservan su estado. Con la API
				o un asistente de IA, list_left_out y bring_back_contacts hacen lo mismo.
			</p>

			<h2 id="after">Después de la importación</h2>
			<p>
				La primera vez que envías a contactos que nunca han recibido un email tuyo, lo reciben por tandas separadas{" "}
				{FIRST_SEND.waitMinutes} minutos, y cada una sale solo si las anteriores rebotaron poco.{" "}
				<Link href={getHelpHref("sending", "first-send")}>Primeros envíos por tandas</Link>
			</p>
			<p>
				Para quitar los contactos que importaste, filtra la <LinkApp href="/contacts">página Contactos</LinkApp> por Origen,
				Importación, marca la casilla de arriba de la lista, que los selecciona todos, y Eliminar.{" "}
				<Link href={getHelpHref("contacts", "select")}>Seleccionar contactos</Link>
			</p>
			{isCloud() && (
				<p>
					Tus contactos activos cuentan como suscriptores de tu plan. Con más de los que permite, los envíos esperan hasta que lo
					mejores. <Link href={getHelpHref("plans")}>Planes y facturación</Link>
				</p>
			)}
		</ArticleHelp>
	);
}
