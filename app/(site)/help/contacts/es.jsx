import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import FigureHelp from "@/components/FigureHelp";
import LinkApp from "@/components/LinkApp";
import { TRIAL_CONTACTS } from "@/lib/actions/contacts";
import { isCloud } from "@/lib/config";
import { MAX_CONTACT_FIELDS, MAX_TAGS, MAX_TAG_LENGTH } from "@/lib/contact-fields";
import { isSpamListEnabled } from "@/lib/domain-reputation";
import { getHelpHref } from "@/lib/help";
import { INTL_LOCALES } from "@/lib/i18n/config";
import { createT } from "@/lib/i18n/locale";
import { createSegmentText } from "@/lib/segment-text";
import { ACTIVITY_DAYS, MAX_SEGMENT_CONDITIONS } from "@/lib/segments";

export default function ContactsEs() {
	const { describeSegment, presets } = createSegmentText(createT("es", "contacts.segmentRules"), INTL_LOCALES.es);
	const showSpamList = isCloud() || isSpamListEnabled();

	return (
		<ArticleHelp slug="contacts">
			<h2 id="statuses">Estados</h2>
			<p>
				La <LinkApp href="/contacts">página Contactos</LinkApp> lista los contactos de la newsletter abierta, con las altas más
				recientes primero, cada uno con su foto de Gravatar o, si no, el logo del dominio de su email o su inicial. Cada uno tiene
				un estado:
			</p>
			<table>
				<thead>
					<tr>
						<th>Estado</th>
						<th>Qué significa</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td>Activo</td>
						<td>Recibe tus números.{isCloud() && " Cuenta como suscriptor de tu plan."}</td>
					</tr>
					<tr>
						<td>Pendiente</td>
						<td>Se ha suscrito y aún no ha hecho clic en el email de confirmación. Hasta entonces no recibe nada más.</td>
					</tr>
					<tr>
						<td>Inactivo</td>
						<td>
							Dejó de abrir y no respondió al <Link href={getHelpHref("list-cleanup")}>email de última oportunidad</Link>, se
							importó como inactivo o lo marcaste tú como inactivo. No recibe números hasta que lo marques como activo.
						</td>
					</tr>
					<tr>
						<td>Dado de baja</td>
						<td>
							Se dio de baja, o le diste de baja tú. Vuelve si se suscribe de nuevo, o si lo vuelves a suscribir porque te lo pidió.
						</td>
					</tr>
					<tr>
						<td>Rebotado</td>
						<td>Su dirección no puede recibir emails. No se le vuelve a escribir nunca.</td>
					</tr>
					<tr>
						<td>Queja de spam</td>
						<td>Marcó uno de tus emails como spam. No se le vuelve a escribir nunca.</td>
					</tr>
				</tbody>
			</table>

			<h2 id="filters">Buscar y filtrar</h2>
			<p>
				Busca por cualquier parte de una dirección de email: <code>@example.com</code> encuentra a todos los de ese dominio, y un{" "}
				<code>*</code> vale por cualquier conjunto de caracteres, como en <code>jane*@example.com</code>. Junto a la búsqueda, los
				filtros acotan la lista:
			</p>
			<ul>
				<li>
					<strong>Estado</strong>: uno de los estados de arriba, cada uno con cuántos contactos lo tienen.
				</li>
				<li>
					<strong>Suscrito</strong>: antes de un día, después de uno o entre dos, ambos incluidos. Los días van en UTC, como las
					fechas de la lista.
				</li>
				<li id="sources" className="scroll-mt-20">
					<strong>Origen</strong>: cómo entraron en tu lista: el formulario de suscripción de tu web, el formulario en tu propia
					web, una importación, a mano, la API o un origen que indicó una llamada a la API. Se fija al añadirlos y no cambia.
				</li>
				<li>
					<strong>Etiqueta</strong>: todos los que tienen una etiqueta, cuando tus contactos tienen etiquetas.{" "}
					<a href="#tags">Etiquetar contactos</a>
				</li>
			</ul>
			<p>
				La cruz de un filtro lo quita, y Borrar filtros los quita todos. Los filtros se guardan en la dirección de la página, así
				que un marcador los conserva. Exportar, en el menú <strong>⋯</strong> de arriba, sigue la búsqueda y los filtros, igual que{" "}
				<a href="#select">seleccionar todos los contactos</a>.
			</p>
			<FigureHelp
				src="/help/contacts/contacts-page.webp"
				alt="La página Contactos: una búsqueda y filtros por estado, fecha de suscripción, origen y etiqueta, y luego cada contacto con una casilla para marcarlo, sus etiquetas, estado, aperturas y clics."
				caption="La página Contactos"
			/>

			<h2 id="select">Seleccionar contactos</h2>
			<p>
				Para cambiar muchos contactos a la vez, marca la casilla al principio de su fila, en la{" "}
				<LinkApp href="/contacts">página Contactos</LinkApp> o en la de un <LinkApp href="/contacts/segments">segmento</LinkApp>.
				Mantén pulsado Mayús al marcar uno para marcar todos los contactos entre ese y el último que marcaste. La casilla de arriba
				de la lista selecciona todos los contactos que encuentran la búsqueda y los filtros, en todas las páginas.
			</p>
			<FigureHelp
				src="/help/contacts/select-contacts.webp"
				alt="Cuatro contactos marcados en la página Contactos, y la barra de abajo: 4 seleccionados, Etiquetas, Estado, Nuevo segmento y Eliminar."
				caption="Seleccionar contactos"
			/>
			<p>Una barra abajo de la pantalla muestra cuántos has seleccionado y qué puedes hacer con ellos:</p>
			<ul>
				<li>
					<strong>Etiquetas</strong>: Añadir etiquetas les pone etiquetas, y Quitar etiquetas quita las que elijas entre las suyas.
					Sus demás etiquetas se quedan. <a href="#tags">Etiquetar contactos</a>
				</li>
				<li>
					<strong>Estado</strong>: Marcar como activos, Marcar como inactivos o Dar de baja, cada uno con a cuántos de ellos
					cambia. Aquí solo los contactos inactivos pasan a activos y solo los activos pasan a inactivos. Para recuperar a alguien
					que se dio de baja o que no ha confirmado, abre su menú y confirma que te pidió recibir tus emails.{" "}
					<a href="#actions">Cambiar un estado</a>
				</li>
				<li>
					<strong>Nuevo segmento</strong> crea un segmento con ellos: reciben su nombre como etiqueta, que es lo que elige el
					segmento, así que etiquetar a alguien más adelante lo añade. <a href="#segments">Segmentos</a>
				</li>
				<li>
					<strong>Eliminar</strong> los elimina, como hace <a href="#actions">Eliminar contacto</a>, y no se puede deshacer.
				</li>
			</ul>
			<p>
				Dar de baja y Eliminar muestran a cuántos contactos cambian y te piden escribir antes ese número. Para eliminar a todos los
				que importaste, por ejemplo, filtra Origen por Importación, marca la casilla de arriba y luego Eliminar. La × de la barra
				quita la selección, y también cambiar la búsqueda, un filtro o la página.
			</p>
			<p>
				Los miembros del equipo pueden seleccionar contactos y cambiar sus etiquetas. Cambiar un estado, crear un segmento y
				eliminar son cosa de los administradores de la newsletter.{" "}
				<Link href={getHelpHref("team", "roles")}>Qué puede hacer cada rol</Link>
			</p>

			<h2 id="contact-page">La página de cada contacto</h2>
			<p>
				Haz clic en un contacto de la <LinkApp href="/contacts">página Contactos</LinkApp> para abrir su página. Arriba: su foto, su
				nombre y su dirección. Debajo, un globo girado hacia su país, junto a cuántos de tus emails ha recibido y qué parte abrió y
				en cuál hizo clic. Más abajo, tres pestañas:
			</p>
			<ul>
				<li>
					<strong>Actividad</strong>, lo más reciente primero: cada email que recibió, cuándo lo abrió, los enlaces en los que hizo
					clic, los que su bandeja de entrada nunca aceptó, y cuándo se suscribió, confirmó o cambió de estado.
				</li>
				<li>
					<strong>Información</strong>: cuándo se suscribió, de dónde vino, su proveedor de email (Gmail, Outlook o su propio
					dominio, como el de su empresa), cuándo confirmó y cuándo hizo clic por última vez, los segmentos en los que está y tus
					otras newsletters en las que está.
				</li>
				<li>
					<strong>Campos y etiquetas</strong>: sus campos, cada uno con lo que lo muestra en tus emails, entre dobles llaves, y sus
					etiquetas.
				</li>
			</ul>
			<FigureHelp
				src="/help/contacts/contact-page.webp"
				alt="La página de un contacto: su país iluminado en un globo, 3 emails recibidos, 67 % abiertos y 33 % con clic, y luego su actividad."
				caption="La página de un contacto"
			/>
			<p>
				Arriba a la derecha, el primer botón cambia su estado, y el menú <strong>⋯</strong> de al lado tiene Editar campos, Editar
				etiquetas y Eliminar contacto. Haz clic en un número para abrir su informe, en una etiqueta para listar a todos los que la
				tienen, y en un segmento para abrir su página.
			</p>
			<p>
				Su actividad guarda cada cambio de estado, cada uno con lo que lo provocó: el enlace para darse de baja de tu email o el
				botón de su app de correo, un rebote o una queja de spam, la limpieza de la lista o su respuesta al email de última
				oportunidad, volver a suscribirse, confirmar, una importación o tú. Así, alguien que se dio de baja y volvió muestra las
				dos cosas, en orden. Antes del 21 de octubre de 2026 solo se guardaban los cambios hechos a mano o con la API: cuando uno
				de ellos deja ver un cambio anterior, ese cambio aparece con fecha anterior a él.
			</p>
			<p>
				Su país sale de donde se suscribió o confirmó o, si entró de otra forma, como una importación, de donde hizo clic por
				primera vez en un enlace de tus emails, y el globo de su página lo ilumina. Biplamail lo lee de su conexión y solo guarda
				el país, nunca la dirección. Las aperturas nunca lo dan, porque las bandejas de entrada cargan las imágenes desde sus
				propios servidores.
				{!isCloud() && " En un servidor propio, los países necesitan Vercel, que indica el país de cada visitante."}
			</p>
			<p>
				Su foto es la que puso en Gravatar, si lo hizo. Si no, aparece su inicial, sobre el logo de su empresa cuando su dirección
				es de su dominio. Google no comparte las fotos de Gmail con otras apps.
			</p>

			<h2 id="details">Nombres, etiquetas y campos</h2>
			<p>
				Además de una dirección de email, cada contacto puede tener un nombre, etiquetas y valores para tus propios campos. En su
				página, o en su menú de la <LinkApp href="/contacts">página Contactos</LinkApp>, Editar campos cambia su nombre y sus
				campos, y Editar etiquetas, sus etiquetas. Junto a cada campo está lo que lo muestra en tus emails, entre dobles llaves,
				como <code>{"{{first_name}}"}</code>: haz clic para copiarlo.
			</p>
			<ul>
				<li>
					<strong>Nombre</strong>: lo que muestra <code>{"{{first_name}}"}</code> en tus emails.{" "}
					<Link href={getHelpHref("writing", "first-name")}>Nombres y campos en tus emails</Link>
				</li>
				<li>
					<strong>Etiquetas</strong>: marcas que un contacto tiene o no, como vip, podcast o cliente, {MAX_TAGS} por contacto como
					mucho. Sirven para agrupar a la gente: listar a todos los que tienen una etiqueta, enviarles algo con un segmento o
					mostrarles una <Link href={getHelpHref("writing", "sections")}>sección</Link> de un número. Las etiquetas van en
					minúsculas, con {MAX_TAG_LENGTH} caracteres como mucho y sin comas, y nunca aparecen en los emails.{" "}
					<a href="#tags">Etiquetar contactos</a>
				</li>
				<li>
					<strong>Campos</strong>: tus propias preguntas con una respuesta para cada contacto, como un apellido, un cumpleaños o un
					plan, en forma de texto, número o fecha, {MAX_CONTACT_FIELDS} como mucho, compartidos entre tus newsletters. La etiqueta
					de cada uno muestra en tus emails la respuesta del lector. <a href="#fields">Añadir campos, paso a paso</a>
				</li>
			</ul>
			<p>
				Cuando la respuesta es sí o no, usa una etiqueta: ¿esta persona es cliente? Cuando es un valor que cambia de una persona a
				otra, usa un campo: ¿en qué empresa trabaja? Los segmentos pueden elegir contactos por ambos.
			</p>
			<p>
				Cuando alguien se suscribe de nuevo, su nombre y sus campos solo rellenan lo que falta, y las etiquetas nuevas se suman a
				las suyas.
			</p>

			<h2 id="tags">Etiquetar contactos</h2>
			<p>
				Elige Editar etiquetas en el menú <strong>⋯</strong> de arriba de la página de un contacto, o en su menú de la{" "}
				<LinkApp href="/contacts">página Contactos</LinkApp>. Escribe una etiqueta y pulsa Intro o una coma después de cada una, o
				elige una que ya hayas puesto a otros contactos: aparecen debajo del campo, las más usadas primero, cada una con cuántos
				contactos la tienen. Haz clic en una, o usa las flechas y luego Intro. Haz clic en la × de una etiqueta para quitarla, y
				luego guarda.
			</p>
			<FigureHelp
				src="/help/contacts/tags.webp"
				alt="La ventana Editar etiquetas de un contacto, con su etiqueta y las etiquetas ya usadas, cada una con cuántos contactos la tienen."
				caption="Etiquetar un contacto"
			/>
			<p>
				Para etiquetar a alguien al entrar, haz clic en Añadir etiquetas cuando lo <a href="#add">añadas a mano</a>. Para etiquetar
				a muchos contactos a la vez, <a href="#select">selecciónalos</a> y elige Etiquetas y luego Añadir etiquetas, o etiqueta a
				todos los que añade una importación. La <Link href={getHelpHref("api-and-ai")}>API y los asistentes de IA</Link> también
				pueden etiquetarlos, y etiquetar a la gente cuando se suscribe desde tu propia web. Haz clic en una etiqueta en la página
				de un contacto para listar a todos los que la tienen.
			</p>

			<h2 id="fields">Añadir campos, paso a paso</h2>
			<p>
				Los campos guardan lo que sabes de cada lector además de su dirección: un apellido, un cumpleaños, un color favorito, el
				plan que tiene. Todos los contactos ya tienen nombre y etiquetas, así que para eso no hace falta ningún campo.
			</p>
			<FigureHelp
				src="/help/contacts/fields.webp"
				alt="La ventana Campos de contacto: cómo un campo muestra el valor de cada lector, y luego seis campos con sus etiquetas para copiar, y el nombre y el tipo de un campo nuevo."
				caption="Tus campos de contacto"
			/>
			<ol>
				<li>
					<strong>Crea tus campos.</strong> Haz clic en Campos arriba de la <LinkApp href="/contacts">página Contactos</LinkApp>, o
					en Campos de contacto en su menú <strong>⋯</strong> en el móvil. En la página de un contacto, Añadir un campo abre la
					misma lista, debajo de sus campos o en Editar campos. Escribe un nombre, como Cumpleaños, elige su tipo (texto, número o
					fecha) y haz clic en el más. Su clave, como <code>birthday</code>, es como lo llaman las importaciones, los segmentos y
					la API, y entre dobles llaves, como <code>{"{{birthday}}"}</code> a su lado, muestra en tus emails el valor de cada
					lector: haz clic para copiarlo. Mientras escribes un número, escribe <kbd>/</kbd> y elige Añadir un campo para crear uno
					ahí, que se pone donde escribiste la barra. Una importación también puede crearte campos, como se explica abajo.
				</li>
				<li>
					<strong>Rellénalos</strong>, de la forma que mejor te venga:
					<ul>
						<li>
							<strong>A mano</strong>: abre la página de un contacto, o su menú al final de su fila, haz clic en Editar campos y
							escribe su nombre y un valor para cada campo. Un campo de fecha abre un calendario: elige el mes y el año arriba,
							luego el día, y la cruz del final lo vacía.
						</li>
						<li>
							<strong>Desde un archivo CSV</strong>: impórtalo desde la <LinkApp href="/contacts">página Contactos</LinkApp>. Cada
							columna muestra adónde va: Nombre, uno de tus campos o un campo nuevo que la importación crea a partir de la
							columna. <Link href={getHelpHref("importing-contacts", "check")}>Revisa antes de importar</Link>
						</li>
						<li>
							<strong>Desde tu formulario de alta</strong>: activa Nombre en{" "}
							<LinkApp href="/newsletters/form">Formulario para tu web</LinkApp>, y los lectores nuevos podrán escribir el suyo
							al suscribirse. El formulario no pide nada más.
						</li>
						<li>
							<strong>Desde tu código o un asistente de IA</strong>: <Link href="/docs/api#add-contact">add_contact</Link>,{" "}
							<Link href="/docs/api#update-contact">update_contact</Link> e{" "}
							<Link href="/docs/api#import-contacts">import_contacts</Link> aceptan un nombre y campos por su clave, como{" "}
							<code>{'"fields": { "birthday": "1990-04-12" }'}</code>, con las fechas como AAAA-MM-DD, y{" "}
							<Link href="/docs/api#create-contact-field">create_contact_field</Link> crea campos nuevos.{" "}
							<Link href={getHelpHref("api-and-ai")}>API y asistentes de IA</Link>
						</li>
					</ul>
				</li>
				<li>
					<strong>Úsalos en tus emails.</strong> En un número, escribe <kbd>/</kbd> y elige un campo en Personalizar, o haz clic en
					el icono de persona al final del asunto, para añadir su etiqueta, como <code>{"{{birthday}}"}</code>. Cada lector recibe
					su propio valor, y un valor por defecto tras una barra, como <code>{"{{plan|free}}"}</code>, aparece a los lectores que
					no tienen uno. Elige un contacto en la vista previa para ver el email con sus valores.{" "}
					<Link href={getHelpHref("writing", "first-name")}>Nombres y campos en tus emails</Link>
				</li>
				<li>
					<strong>Elige lectores con ellos.</strong> Los <a href="#segments">segmentos</a> eligen contactos por sus campos, como
					todos los del plan Pro.
				</li>
			</ol>
			<p>
				Un valor tiene que encajar con su campo: un campo de número acepta un número, y uno de fecha, un día. Vacía un valor para
				quitarlo. Eliminar un campo oculta sus valores en todos los contactos, y volver a añadirlo los recupera.
			</p>

			<h2 id="segments">Segmentos</h2>
			<p>
				Un segmento elige algunos de tus contactos con unas pocas condiciones, y se mantiene al día cuando cambian. Segmentos,
				arriba de la <LinkApp href="/contacts">página Contactos</LinkApp>, abre <LinkApp href="/contacts/segments">los tuyos</LinkApp>,
				cada uno con sus contactos activos, qué parte de tu lista son y cuántos abrieron en los últimos {ACTIVITY_DAYS} días. Nuevo
				segmento abre el editor, con algunos puntos de partida:
			</p>
			<ul>
				{presets.map((segment) => (
					<li key={segment.name}>
						<strong>{segment.name}</strong>: {describeSegment(segment).toLowerCase()}.
					</li>
				))}
			</ul>
			<p>
				Para contactos que eliges uno a uno, <a href="#select">selecciónalos</a> y haz clic en Nuevo segmento en la barra. Las
				condiciones pueden ser sobre aperturas y clics, números perdidos seguidos, el número de emails abiertos, la fecha de
				suscripción, dónde se suscribieron (el formulario de suscripción de tu web, el formulario en tu propia web, una
				importación, a mano o la API), la dirección de email, una etiqueta, si tienen nombre y tus propios campos,{" "}
				{MAX_SEGMENT_CONDITIONS} como mucho. Un segmento cumple todas sus condiciones, o cualquiera de ellas. En el paso de envío,
				elige uno para enviar un número solo a sus contactos. <Link href={getHelpHref("sending", "who")}>Quién lo recibe</Link> En
				el editor, elige uno para mostrar una parte de un número solo a sus contactos.{" "}
				<Link href={getHelpHref("writing", "sections")}>Secciones para algunos lectores</Link>
			</p>
			<p>
				Haz clic en un segmento para abrir su página, como Segmentos / {presets[0].name}, cuya flecha atrás vuelve a todos. Arriba:
				sus contactos activos, qué parte de ellos abrió e hizo clic en los últimos {ACTIVITY_DAYS} días junto a toda tu lista, y
				las campañas enviadas a él. Debajo, sus contactos de todos los estados, con la búsqueda y los filtros de la página
				Contactos, y una casilla para marcar cada uno y <a href="#select">cambiarlos a la vez</a>. Editar cambia su nombre y sus
				condiciones, y el menú <strong>⋯</strong> exporta sus contactos o elimina el segmento, cuyos contactos se quedan.
			</p>
			<FigureHelp
				src="/help/contacts/segment.webp"
				alt="La página de un segmento: sus contactos activos, aperturas y clics junto a toda la lista y las campañas, y luego sus contactos filtrados por estado, cada uno con una casilla para marcarlo."
				caption="La página de un segmento"
			/>
			<p>
				Las cifras son de contactos activos, a los que va un número. Las condiciones con fechas cuentan hacia atrás desde ahora, así
				que &ldquo;abrió en los últimos 30 días&rdquo; sigue al tiempo, y un envío lee su segmento cuando sale. Un segmento al que
				va un número programado o enviándose, o que tiene una sección, no se puede eliminar hasta que ese número vaya a otro sitio
				o cambie la sección.
			</p>

			<h2 id="add">Añadir contactos</h2>
			<p>
				Haz clic en Añadir contactos, arriba de la <LinkApp href="/contacts">página Contactos</LinkApp>, y elige cómo entra la gente
				en tu lista:
			</p>
			<FigureHelp
				src="/help/contacts/add-contacts.webp"
				alt="La ventana Añadir contactos: Importar un CSV, Con la API, Formulario para tu web y A mano, cada uno con para qué sirve."
				caption="Añadir contactos"
			/>
			<ul>
				<li>
					<strong>Importar un CSV</strong> trae una lista entera, como una exportación de beehiiv, Substack o Mailchimp.{" "}
					<Link href={getHelpHref("importing-contacts")}>Importar contactos</Link>
				</li>
				<li>
					<strong>Con la API</strong> muestra la petición que suscribe a alguien desde tu propia web o app, con tu newsletter
					dentro, y dónde crear su clave. Una petición también puede etiquetarlo.{" "}
					<Link href={getHelpHref("api-and-ai")}>API y asistentes de IA</Link>
				</li>
				<li>
					<strong>Formulario para tu web</strong> abre el <LinkApp href="/newsletters/form">formulario de alta</LinkApp> para
					pegarlo en tu web, tu blog o tu página de enlaces: los lectores que se suscriben ahí entran solos.{" "}
					<Link href={getHelpHref("website", "form-on-your-site")}>Un formulario de alta en tu propia web</Link>
				</li>
				<li>
					<strong>A mano</strong> añade a una persona, como se explica abajo.
				</li>
			</ul>
			<p>
				La <Link href={getHelpHref("website", "signups")}>web</Link> de tu newsletter también recoge altas, desde su portada y las
				páginas de sus números.
			</p>
			<p>
				Para añadir a alguien a mano, elige A mano y escribe su dirección de email. El nombre es opcional, y las etiquetas también:
				haz clic en Añadir etiquetas, escribe una etiqueta y pulsa Intro, o elige una que ya hayas puesto a otros contactos. Marca
				que ha aceptado recibir tus emails y haz clic en Añadir. Entra al momento, sin email de confirmación, y recibe tu email de
				bienvenida si lo tienes activado. Si ya está en tu lista, se queda como está:{" "}
				<a href="#details">edita su nombre y sus etiquetas</a> en su página.
				{isCloud() &&
					` Sin plan, puedes añadir ${TRIAL_CONTACTS.limit} contactos al día, suficiente para probarlo contigo.`}
			</p>

			<h2 id="actions">Cambiar un estado y eliminar</h2>
			<p>
				El menú de cada contacto, al final de su fila, tiene lo que se le puede aplicar, igual que la parte de arriba a la derecha
				de su página: el primer botón muestra su estado y abre los cambios que permite, y el menú <strong>⋯</strong> tiene el
				resto:
			</p>
			<ul>
				<li>
					<strong>Editar campos</strong> cambia su nombre y sus campos.
				</li>
				<li>
					<strong>Editar etiquetas</strong> pone y quita sus etiquetas, con las de tus otros contactos para elegir.
				</li>
				<li>
					<strong>Marcar como activo</strong> recupera a un contacto inactivo: recibe tu siguiente número. En un contacto pendiente,
					se salta el email de confirmación, después de que confirmes que te pidió tus emails.
				</li>
				<li>
					<strong>Marcar como inactivo</strong> deja de enviar números a un contacto activo sin darle de baja, como hace la limpieza
					de la lista. Puedes volver a marcarlo como activo cuando quieras.
				</li>
				<li>
					<strong>Dar de baja</strong> deja de enviarle cualquier email.
				</li>
				<li>
					<strong>Volver a suscribir</strong> recupera a alguien que se dio de baja. Hazlo solo si te lo pidió: Biplamail te pide
					confirmarlo y guarda quién lo hizo y cuándo. Quien se dio de baja no se puede marcar como inactivo, así que solo vuelve
					de esta forma o suscribiéndose de nuevo.
				</li>
				<li>
					<strong>Eliminar contacto</strong> lo borra con sus fechas y su actividad, y no se puede deshacer. De quien se dio de
					baja, rebotó o se quejó de spam, Biplamail guarda una huella de la dirección, para que añadirla de nuevo nunca le
					envíe emails. Cualquier otro se puede volver a añadir como un contacto nuevo.
				</li>
			</ul>
			<p>
				Para cambiar el estado de muchos a la vez o eliminarlos, <a href="#select">selecciónalos</a>: la barra de abajo tiene
				Estado y Eliminar. La casilla de arriba de la lista elige todos los contactos que encuentran la búsqueda y los filtros, en
				todas las páginas.
			</p>
			<p>
				Los contactos rebotados y con queja de spam conservan su estado: su dirección no puede recibir emails, o marcaron uno de
				tus emails como spam. Cambiar un estado no envía ningún email. La{" "}
				<Link href={getHelpHref("api-and-ai")}>API y los asistentes de IA</Link> también pueden cambiar estados, con las mismas
				reglas.
			</p>

			<h2 id="export">Exportar</h2>
			<p>
				Exportar, en el menú <strong>⋯</strong> de arriba de la <LinkApp href="/contacts">página Contactos</LinkApp>, descarga los
				contactos que cumplen tus filtros en un archivo CSV, con su nombre, sus etiquetas y una columna por campo. En la página de
				un segmento, descarga los del segmento. Sus columnas vuelven a entrar tal cual con la importación, así que también sirve de
				copia de seguridad.
			</p>

			<h2 id="undeliverable">Direcciones a las que nadie llega</h2>
			<p>
				Cuando una dirección tiene un rebote duro o resulta ser una trampa de spam, Biplamail la recuerda para todos los remitentes:
				las importaciones y las altas la dejan fuera, y los envíos se la saltan y muestran el contacto como rebotado. Una dirección
				rebotada se recuerda 180 días; una trampa de spam, para siempre.
			</p>
			<p>
				Biplamail también comprueba en segundo plano que los dominios de tus contactos pueden recibir emails. Los contactos de uno
				que no puede aparecen como rebotados, con la marca &ldquo;Sin servidor de correo&rdquo;, y vuelven solos en cuanto puede.
				{showSpamList &&
					" Los contactos de un dominio de spam conocido aparecen como rebotados, con la marca “Dominio de spam”, salvo que alguna vez abrieran o hicieran clic."}{" "}
				<Link href={getHelpHref("list-cleanup", "domains")}>
					{showSpamList ? "Dominios de spam y dominios sin correo" : "Dominios que no pueden recibir emails"}
				</Link>
			</p>
		</ArticleHelp>
	);
}
