import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import FigureHelp from "@/components/FigureHelp";
import LinkApp from "@/components/LinkApp";
import { MAX_AUTHORS } from "@/lib/author-rules";
import { isCloud } from "@/lib/config";
import { getHelpHref } from "@/lib/help";
import { createLocaleFormat } from "@/lib/i18n/locale";
import { SAMPLE_FIRST_NAMES, firstNameTag } from "@/lib/merge-tags";
import { getSignupScale } from "@/lib/plans";
import { UNSUBSCRIBE_PLACEHOLDER } from "@/lib/render-email";
import { MAX_SECTION_GROUPS, MAX_SECTIONS } from "@/lib/sections";
import { MAX_TEST_RECIPIENTS, OUTSIDE_TEST_ADDRESSES_PER_DAY, TESTS_PER_OUTSIDE_ADDRESS_IN_REVIEW, TESTS_PER_OUTSIDE_ADDRESS_PER_DAY } from "@/lib/test-email-rules";

export default function WritingEs() {
	const { formatNumber } = createLocaleFormat("es");

	return (
		<ArticleHelp slug="writing">
			<h2 id="steps">Escribir, revisar, enviar</h2>
			<p>
				Empieza un borrador con Nueva, en la <LinkApp href="/campaigns">página Campañas</LinkApp>. Una campaña pasa por tres pasos,
				que ves arriba: Escribir, donde pones el asunto, el texto de vista previa y el número, y eliges su{" "}
				<Link href={getHelpHref("writing", "author")}>autor</Link>; Revisar, con su autor y una lista de lo que hay que corregir
				antes de que pueda salir y de lo que puede verse mal; y Enviar, donde eliges quién lo recibe y cuándo
				{isCloud() && (
					<>
						, con <Link href={getHelpHref("sending", "tips")}>consejos para más aperturas</Link> antes de que salga si tu número
						tiene alguno
					</>
				)}
				. Todo se guarda mientras escribes, y una marca te avisa cada vez que se guarda. Mientras editas, la{" "}
				<Link href={getHelpHref("getting-started", "sidebar")}>barra lateral</Link> se pliega a sus iconos para dejar más espacio
				al número.
			</p>
			<p>
				Cuando ya tienes una campaña, Nueva te pregunta cómo empezar: En blanco, o Copiar una campaña, que muestra tus campañas,
				enviadas o no. La que elijas se abre como un borrador nuevo con su asunto, seguido de (copia), su texto de vista previa, su
				contenido y su autor. La campaña que copiaste se queda como está.
			</p>
			<p>
				El texto de vista previa es lo que muestran las bandejas de entrada después del asunto. Si no hay, muestran las primeras
				palabras de tu número.
			</p>

			<h2 id="author">El autor</h2>
			<p>
				Autor, bajo el texto de vista previa, dice quién ha escrito el número: su nombre, su email y, si quieres, su foto. Los
				lectores ven «Por» y su nombre, tras su foto si la tiene, al principio del email y bajo el título de la página del número
				en tu <Link href={getHelpHref("website", "issue-pages")}>web</Link>. Las respuestas al número van a su email, que nunca se
				muestra en el número ni en su página.
			</p>
			<p>
				Un número necesita un autor antes de salir: si no tiene, la lista del{" "}
				<Link href={getHelpHref("sending", "review")}>paso de revisión</Link> te lo pide. En el primer número de tu newsletter,
				Añadir un autor empieza con tu nombre y tu email, o con la dirección de respuesta que tenías, y puedes cambiarlos. Tu primer
				autor es el autor por defecto de tu newsletter: cada número nuevo empieza con él, y las respuestas a tus emails de
				bienvenida, de confirmación y de última oportunidad le llegan a él. Elige otro por defecto en Autor, en la{" "}
				<LinkApp href="/newsletters/sender">página Remitente</LinkApp>. Haz clic en el autor de un número para elegir otro para
				ese número, añadir uno, hasta {MAX_AUTHORS} por newsletter, o editar el que elegiste. Una foto que no es cuadrada se abre
				para recortarla: arrástrala a su sitio y haz zoom hasta que encaje. Para cada autor, elige dónde se muestra:
			</p>
			<ul>
				<li>
					<strong>Mostrar en la web</strong>: su nombre bajo el título de las páginas de sus números. Si lo desactivas, la página
					muestra el nombre de tu newsletter, como en los números sin autor.
				</li>
				<li>
					<strong>Mostrar en los emails</strong>: su nombre al principio de los emails de sus números, junto a Leer en la web.
				</li>
			</ul>
			<p>
				Con los dos desactivados, los lectores no ven quién lo ha escrito, y las respuestas siguen yendo al autor. Un cambio en un
				autor se ve al momento en las páginas de sus números y en los números que aún no has enviado: los emails que ya han salido
				conservan el autor con el que salieron. Cualquiera de tu <Link href={getHelpHref("team")}>equipo</Link> puede añadir un
				autor y elegirlo; los administradores de tu newsletter, además, los editan y los quitan, y eligen el autor por defecto. Si
				quitas un autor, su nombre desaparece de las páginas de sus números, y si quitas el autor por defecto, pasa a serlo el
				primero de los demás. Los números que enviaste o programaste antes de que hubiera autores se quedan como están: salen sin
				nombre, y sus respuestas van a tu autor por defecto.
			</p>

			<h2 id="editor">El editor</h2>
			<ul>
				<li>
					<strong>Formato</strong>: selecciona texto para ponerlo en negrita, en cursiva o tachado, añadir un enlace, dos tamaños
					de título y una cita.
				</li>
				<li>
					<strong>Comandos con barra</strong>: escribe <kbd>/</kbd> en una línea vacía para añadir texto, tres tamaños de título,
					listas con viñetas y numeradas, una cita, un separador, una imagen, un{" "}
					<Link href={getHelpHref("writing", "buttons")}>botón</Link>, un recuadro, que destaca un bloque sobre un fondo gris, o{" "}
					<Link href={getHelpHref("writing", "html")}>tu propio HTML</Link>. Debajo, Personalizar tiene una{" "}
					<Link href={getHelpHref("writing", "sections")}>sección para algunos lectores</Link>, luego el{" "}
					<Link href={getHelpHref("writing", "first-name")}>nombre y tus propios campos</Link>, y Añadir un campo para crear uno
					nuevo sin salir del número. Las flechas del teclado recorren el menú. Sigue escribiendo tras la barra para encontrar
					cualquiera, como <kbd>/cita</kbd> o el nombre de un campo.
				</li>
				<li>
					<strong>Enlaces</strong>: selecciona texto, pulsa <kbd>⌘ K</kbd> (<kbd>Ctrl K</kbd> en Windows) y pega la dirección. Una
					dirección de email se convierte en un enlace que abre un email para ella.
				</li>
				<li>
					<strong>Markdown</strong>: los atajos funcionan mientras escribes, como <code>#</code> y un espacio para un título,{" "}
					<code>-</code> para una lista o <code>&gt;</code> para una cita.
				</li>
			</ul>
			<FigureHelp
				src="/help/writing/slash-menu.webp"
				alt="El menú de la barra bajo un párrafo: texto, tres títulos, viñetas, números, una cita, un separador, una imagen, un botón, un recuadro y HTML, y luego una sección y los campos de contacto, con Añadir un campo."
				caption="El menú de la barra"
			/>

			<h2 id="pictures">Imágenes</h2>
			<p>
				Pega una imagen, suéltala en el editor o escribe <kbd>/</kbd> y elige Imagen para subir una o usar una que ya subiste.
				Funcionan PNG, JPEG, GIF y WebP, de menos de 4 MB. Las imágenes más anchas se reducen a {formatNumber(1200)} píxeles. Una
				imagen aparece al momento y se sube en segundo plano, y su dirección nunca cambia, así que los emails enviados la siguen
				mostrando.
			</p>
			<p>
				Arrastra los tiradores de los lados de una imagen para cambiar su tamaño. Pasa el puntero por encima para ver su barra de
				herramientas, dentro de su borde superior (en una pantalla táctil, toca la imagen): colócala a la izquierda, en el centro o
				a la derecha, añade su texto alternativo o elimínala. Los emails y tu web la mantienen donde la pusiste.
			</p>
			<FigureHelp
				src="/help/writing/picture-toolbar.webp"
				alt="Una imagen en el editor con su barra de herramientas: alinear a la izquierda, al centro y a la derecha, Alt y eliminar."
				caption="Una imagen y su barra de herramientas"
			/>
			<p>
				El texto alternativo describe la imagen en pocas palabras, para los lectores que no pueden verla, las bandejas de entrada
				que bloquean imágenes y los buscadores que leen tu web. Haz clic en Alt y escríbelo: se guarda mientras escribes, y{" "}
				<kbd>Intro</kbd> lo cierra. El botón Alt queda resaltado cuando una imagen tiene uno.
			</p>

			<h2 id="buttons">Botones</h2>
			<p>
				Escribe <kbd>/</kbd> y elige Botón para añadir un enlace que tus lectores no se pierdan, como Leer la historia completa o
				Apúntate a la lista de espera. Escribe su texto directamente en el botón, pulsa <kbd>Intro</kbd> y pega el enlace que
				abre: una dirección web, o una de email, que abre un email para ella. Otro <kbd>Intro</kbd> sigue debajo. Mientras escribes
				en un botón, una barra encima muestra adónde lleva, lo coloca a la izquierda, en el centro o a la derecha, y lo elimina, cosa
				que puedes <Link href={getHelpHref("writing", "deleting-blocks")}>deshacer</Link>. Haz clic en su enlace, o pulsa{" "}
				<kbd>⌘ K</kbd>, para cambiarlo. Los nombres y los campos funcionan en su texto y en su enlace.
			</p>
			<FigureHelp
				src="/help/writing/button.webp"
				alt="Un botón en el editor con el verde de la newsletter, con su texto escrito encima y la barra que lo coloca, muestra su enlace y lo elimina."
				caption="Un botón y la barra de encima"
			/>
			<p>
				Los botones toman el <Link href={getHelpHref("design", "customize")}>tema</Link> de tu newsletter: su color de acento, con
				un texto que se lee bien sobre él, y sus esquinas, en tus emails y en tu web. Cámbialos en{" "}
				<LinkApp href="/newsletters/design">Diseño</LinkApp>, y todos los botones cambian con él. Un botón necesita su texto y su
				enlace antes de que el número pueda salir: un <Link href={getHelpHref("writing", "problems")}>punto rojo</Link> a su lado
				dice cuál falta en cuanto sigues escribiendo, y también lo dice el paso de revisión.
			</p>

			<h2 id="html">Bloques HTML</h2>
			<p>
				Escribe <kbd>/</kbd> y elige HTML para añadir tu propio HTML a un número, como una tabla, el banner de un patrocinador o una
				firma. Pégalo o escríbelo, y sus etiquetas, atributos y estilos se muestran en color. Haz clic en Hecho o pulsa{" "}
				<kbd>Esc</kbd> cuando termines: el bloque muestra entonces lo que reciben los lectores, con el diseño de email de tu
				newsletter. Haz clic en él para volver a cambiarlo, y <Link href={getHelpHref("writing", "preview")}>Vista previa</Link> lo
				muestra en el email completo.
			</p>
			<FigureHelp
				src="/help/writing/html-block.webp"
				alt="Dos bloques HTML en el editor: la tarjeta de un patrocinador tal como la reciben los lectores, y una despedida abierta con su código en color."
				caption="Dos bloques HTML, el segundo abierto"
			/>
			<p>
				Para eliminar un bloque, haz clic en él y luego en la papelera junto a Hecho. Desaparece al momento, y{" "}
				<Link href={getHelpHref("writing", "deleting-blocks")}>Deshacer</Link> lo recupera.
			</p>
			<p>
				Tus emails y tu web reciben el mismo bloque, limpiado antes. Se quitan los scripts, los formularios, los frames, las
				etiquetas <code>&lt;style&gt;</code>, las clases y los ids, y también los estilos que podrían colocar el bloque encima del
				resto del número, como <code>position</code> o un margen negativo. Pon en su lugar el estilo de cada elemento en línea, con{" "}
				<code>style=&quot;…&quot;</code>. Las tablas, los colores, las fuentes, los bordes, los espacios y los tamaños se quedan, y
				también <code>object-fit</code>: una imagen con <code>object-fit: cover</code> llena el tamaño que le das, recortada para
				encajar en lugar de estirada. Los enlaces y las imágenes necesitan su dirección completa, empezando por{" "}
				<code>https://</code>. Los nombres y los campos funcionan en su texto y en sus enlaces.
			</p>
			<p>
				Mientras editas un bloque, la línea bajo su HTML señala las etiquetas que no cuadran, como una <code>&lt;table&gt;</code>{" "}
				sin cerrar, que puede tragarse todo lo que viene detrás, y lo que quita la limpieza. Cuando haces clic en Hecho, te lo dice
				un <Link href={getHelpHref("writing", "problems")}>punto ámbar</Link> junto al bloque, y también el{" "}
				<Link href={getHelpHref("sending", "review")}>paso de revisión</Link>.
			</p>
			<p>
				Lo que se inserta con un script, como un reproductor de vídeo o un formulario de alta de otra web, no puede funcionar en un
				email: enlázalo en su lugar. Donde el HTML no fija una fuente o un color, tu web muestra el bloque con los suyos.
			</p>

			<h2 id="moving-blocks">Mover bloques</h2>
			<p>
				Con un ratón, aparece un asa a la izquierda del párrafo, título, lista, imagen, recuadro, botón, bloque HTML o sección que
				tienes bajo el puntero. Arrástrala para mover el bloque: se levanta de su sitio, y un recuadro de su tamaño muestra dónde
				caerá, mientras los bloques de alrededor se apartan para dejarle sitio. Cerca de la parte de arriba o de abajo de la
				pantalla la página se desplaza, y también con el trackpad o la rueda del ratón, así que un bloque puede ir a cualquier
				parte del número. Cae entre bloques, nunca dentro de una sección, que se mueve como un solo bloque. Escape lo devuelve a su
				sitio. Haz clic en el asa para seleccionar el bloque. Con el teclado, <kbd>⌘ Mayús ↑</kbd> y <kbd>⌘ Mayús ↓</kbd>{" "}
				(<kbd>Ctrl</kbd> en lugar de <kbd>⌘</kbd> en Windows) mueven el bloque en el que está el cursor. Los movimientos se deshacen
				como cualquier otro cambio.
			</p>
			<FigureHelp
				src="/help/writing/moving-blocks.webp"
				alt="Un título arrastrado por su asa, sobre un recuadro de su tamaño donde va a caer, con los bloques de debajo dejándole sitio."
				caption="Arrastrar un bloque por su asa"
			/>

			<h2 id="deleting-blocks">Eliminar bloques</h2>
			<p>
				Las imágenes, los botones y los bloques HTML desaparecen en cuanto los eliminas, con su papelera o con el teclado. Un
				mensaje arriba de la página te lo dice durante unos segundos: haz clic en Deshacer para recuperar el bloque, o pulsa{" "}
				<kbd>⌘ Z</kbd> (<kbd>Ctrl Z</kbd> en Windows), como indica su botón. El mensaje desaparece en cuanto cambias otra cosa,
				porque deshacer desharía eso primero.
			</p>

			<h2 id="problems">Lo que puede verse mal</h2>
			<p>
				Un punto a la izquierda de un bloque marca algo que puede verse mal a tus lectores. El ámbar es algo que revisar, como un
				enlace sin dirección o a una dirección de ejemplo como example.com, un{" "}
				<Link href={getHelpHref("writing", "first-name")}>nombre o campo</Link> que deja un hueco a los lectores que no lo tienen,
				un bloque HTML cuyas etiquetas no cuadran, o texto que quedó de una plantilla, como Lorem ipsum. El rojo es algo que hay
				que corregir antes de que el número pueda salir, como un botón sin enlace.
			</p>
			<FigureHelp
				src="/help/writing/problems.webp"
				alt="Un borrador con puntos ámbar y rojos junto a sus bloques, uno de ellos diciendo que su enlace va a example.com, una dirección de ejemplo."
				caption="Puntos junto a lo que puede verse mal"
			/>
			<p>
				Pasa el puntero por un punto para leer qué pasa, o haz clic en él para ir allí: las palabras en cuestión quedan
				seleccionadas, un botón abre su enlace y un bloque HTML su HTML, con lo que falla debajo. El{" "}
				<Link href={getHelpHref("sending", "review")}>paso de revisión</Link> los muestra todos, y su Editar contenido te lleva de
				vuelta a cada uno, resaltado un momento.
			</p>

			<h2 id="first-name">Nombres y campos en tus emails</h2>
			<p>
				<code>{"{{first_name}}"}</code> muestra el nombre de cada lector. Escribe <kbd>/</kbd> y elige Nombre en Personalizar, o haz
				clic en el icono de la persona al final del asunto. Los dos añaden <code>{firstNameTag()}</code>: la palabra tras la barra es
				lo que ven los lectores sin nombre, así que «Hola, {"{{first_name|lector}}"}» se lee «Hola, {SAMPLE_FIRST_NAMES.es}» o «Hola,
				lector». Cambia la palabra, o bórrala y deja la barra, <code>{"{{first_name|}}"}</code>, para no mostrar nada. Un nombre o
				un campo sin barra lleva un <Link href={getHelpHref("writing", "problems")}>punto ámbar</Link> junto a su línea, porque los
				lectores sin ese dato verían un hueco. En el editor, los nombres y los campos aparecen sobre un fondo gris: pasa el puntero
				por uno para ver su frase tal como la lee {SAMPLE_FIRST_NAMES.es}, y como la lee un lector sin ese dato.
			</p>
			<p>
				También puedes escribirlos. Después de <kbd>{"{{"}</kbd>, el editor te sugiere el nombre y tus campos, y va acotando
				mientras escribes: pulsa <kbd>Intro</kbd> o haz clic en uno para completar su etiqueta, o sigue escribiendo para
				ignorarlos. <kbd>Esc</kbd> los oculta.
			</p>
			<FigureHelp
				src="/help/writing/fields.webp"
				alt="El editor sugiriendo el nombre y los campos de la cuenta mientras se escribe una etiqueta: empresa, plan, puntos y cumpleaños."
				caption="Campos sugeridos mientras escribes"
			/>
			<p>
				Tus propios <Link href={getHelpHref("contacts", "fields")}>campos de contacto</Link> funcionan igual, por su clave:{" "}
				<code>{"{{birthday}}"}</code>, <code>{"{{plan|gratis}}"}</code>. El menú de la barra los muestra después del nombre, y si
				escribes el nombre de un campo tras la barra, como <kbd>/birthday</kbd>, lo encuentras enseguida. Añadir un campo, al final,
				abre tus campos: ponle nombre a uno nuevo y pulsa <kbd>Intro</kbd>, y aparece donde escribiste la barra. El icono de la
				persona del asunto también los muestra, cuando tienes alguno, y termina en Cómo añadir nombres y campos a los contactos, que
				abre <Link href={getHelpHref("contacts", "fields")}>Añadir campos, paso a paso</Link>. El texto se muestra tal cual, un
				número con los miles separados ({formatNumber(1250)}) y una fecha escrita entera (12 de abril de 1991). Un lector sin ese
				dato ve el texto de reserva, o nada. Las etiquetas nunca aparecen en los emails: sirven para elegir quién recibe un número,
				con <Link href={getHelpHref("contacts", "segments")}>segmentos</Link>, y quién ve una{" "}
				<Link href={getHelpHref("writing", "sections")}>sección</Link> de él.
			</p>
			<p>
				Los nombres y los campos funcionan en el asunto, el texto de vista previa y el contenido, y en tus emails de bienvenida, de
				confirmación y de última oportunidad. Tu web y las páginas de sus números siempre muestran el texto de reserva, así que los
				datos de un lector nunca son públicos. La vista previa muestra el nombre {SAMPLE_FIRST_NAMES.es}, sin valores en los campos, o
				los datos del contacto que <Link href={getHelpHref("writing", "preview")}>elijas en ella</Link>. Un email de prueba muestra
				el contacto con el que lo envías, o {SAMPLE_FIRST_NAMES.es}, o tu propio nombre y tus campos si eres uno de tus contactos. El
				paso de revisión señala cualquier otro <code>{"{{...}}"}</code>, como una etiqueta de otra plataforma o un campo que
				eliminaste, porque saldría tal como está escrito.
			</p>

			<h2 id="sections">Secciones para algunos lectores</h2>
			<p>
				Una sección muestra parte de un número solo a algunos de tus lectores, o solo en tus emails o solo en tu web. Todos a los
				que envías el número lo siguen recibiendo: un lector para el que no es la sección recibe el mismo email sin ella.
			</p>
			<p>
				Selecciona el texto de los bloques que quieres meter en ella y haz clic en Quién ve esto, el cuadrado discontinuo al final
				de la barra de encima. O escribe <kbd>/</kbd>, elige Sección y escribe dentro. Un borde discontinuo marca dónde empieza y
				termina la sección, y su etiqueta dice quién la ve y dónde, como{" "}
				<strong>Solo lectores con la etiqueta «vip» · Solo email</strong>, con la etiqueta o el segmento entre comillas. Haz clic en
				la etiqueta para cambiarlos:
			</p>
			<ul>
				<li>
					<strong>Quién ve esta sección</strong>: todos, los lectores con una{" "}
					<Link href={getHelpHref("contacts", "tags")}>etiqueta</Link>, o los lectores de un{" "}
					<Link href={getHelpHref("contacts", "segments")}>segmento</Link>, como tus suscriptores más nuevos o los que han abierto
					hace poco. Cada opción de la lista muestra cuántos de los lectores a los que envías el número tiene, y la que elegiste lo
					muestra entre paréntesis, como Lectores con la etiqueta «vip» (12). Todos menos ellos le da la vuelta, para los lectores
					sin la etiqueta o fuera del segmento. Nuevo segmento, al final de la lista, o Añadir segmentos mientras no tengas ninguno,
					crea uno sin salir del número.
				</li>
				<li>
					<strong>Mostrar en</strong>: email y web, solo email o solo web. Tu web no sabe quién la lee, así que una sección pasa a
					ser solo email en cuanto eliges sus lectores. Si vuelves a ponerla en la web, la ve cualquier visitante de tu web.
				</li>
			</ul>
			<p>
				Añadir una versión para los demás pone justo debajo la sección contraria, para los lectores que esta deja fuera, como un
				agradecimiento para tus VIP y una invitación para todos los demás. Quitar la sección y mantener su contenido devuelve sus
				bloques al número, para todos.
			</p>
			<FigureHelp
				src="/help/writing/section.webp"
				alt="Una sección en el editor con sus ajustes abiertos: solo lectores con la etiqueta member, 12 de los lectores del número, solo en los emails."
				caption="Una sección y quién la ve"
			/>
			<p>
				Las secciones de cada lector se deciden cuando sale su email, con sus etiquetas y segmentos de ese momento. Una sección
				puede contener <Link href={getHelpHref("writing", "html")}>bloques HTML</Link> pero no otra sección, y el HTML de un bloque
				HTML no puede crearla: pon la sección alrededor del bloque. Un número admite {MAX_SECTIONS} secciones con{" "}
				{MAX_SECTION_GROUPS} etiquetas o segmentos como mucho. Un segmento no se puede eliminar mientras un número programado o en
				envío tenga una sección para él. En un borrador, una sección cuyo segmento se ha eliminado lleva un{" "}
				<Link href={getHelpHref("writing", "problems")}>punto rojo</Link> y frena el número hasta que elijas quién la ve.
			</p>
			<p>
				La <Link href={getHelpHref("writing", "preview")}>vista previa</Link> muestra el número tal como lo recibe cada lector. Un
				email de prueba lleva todas las secciones que puede tener un email, para revisarlas todas en tu bandeja de entrada, o las
				del contacto con el que lo envías. Las secciones sirven para lo que le importa a cada lector, no para secretos: un lector
				puede reenviar su email.
			</p>

			<h2 id="footer">El pie</h2>
			<p>
				Cada email termina con su pie, que el editor muestra bajo tu número: por qué lo reciben los lectores, con el nombre de tu
				newsletter, el enlace para darse de baja y tu dirección postal, que piden las leyes contra el spam. Va en todos los emails
				y no se puede quitar.
				{isCloud() && " Hasta que pongas tu propia dirección, es la dirección de la empresa de Biplamail."}
			</p>
			<p>
				Editar nombre y Editar dirección, debajo, abren los ajustes de tu newsletter en otra pestaña: su nombre en la{" "}
				<LinkApp href="/newsletters/general">página General</LinkApp>, su dirección en la{" "}
				<LinkApp href="/newsletters/sender">página Remitente</LinkApp>. Guarda allí y vuelve al número: el pie muestra el cambio, y
				también el <Link href={getHelpHref("sending", "review")}>paso de revisión</Link>. Sin dirección, Añadir una dirección
				postal te lleva allí, porque un número no puede salir sin ella. Los enlaces aparecen para los administradores de tu
				newsletter, que son quienes cambian sus ajustes. Un número solo para la web no envía ningún email, así que no tiene pie. Un{" "}
				<Link href={getHelpHref("writing", "other")}>email entero en HTML</Link> puede llevar el suyo.
			</p>

			<h2 id="preview">Vista previa y emails de prueba</h2>
			<p>
				Vista previa, en el paso de escribir y en el menú <strong>⋯</strong> de cualquier paso, muestra el email en la ventana de
				una aplicación de correo en un ordenador, o en Gmail en un móvil: primero la bandeja de entrada, con un dedo tocando la fila
				del número hasta que lo abres, y luego el email. En tu propio móvil, Móvil muestra el email tal cual, de borde a borde. Un
				enlace en el que haces clic se abre en otra pestaña, y la vista previa se queda en el email. Pulsa <kbd>Esc</kbd> para
				cerrarla. Cuando la campaña se ha enviado, Vista previa sigue en el menú <strong>⋯</strong> de arriba de su{" "}
				<Link href={getHelpHref("sending", "report")}>informe</Link>.
			</p>
			<p>
				Lector de ejemplo, arriba a la izquierda, muestra el email tal como lo recibe una lectora llamada {SAMPLE_FIRST_NAMES.es}. Haz
				clic para elegir en su lugar uno de tus contactos activos, primero los más nuevos, cada uno con su foto como en la{" "}
				<LinkApp href="/contacts">página Contactos</LinkApp>, o busca uno escribiendo cualquier parte de su email o de su nombre.
				El asunto, el texto de vista previa y el email se leen entonces como los recibe esa persona, con su nombre y los valores de
				sus campos, o los textos de reserva donde no los tiene, y las{" "}
				<Link href={getHelpHref("writing", "sections")}>secciones</Link> que le dan sus etiquetas y segmentos. Sigue elegido
				mientras la campaña esté abierta. Un número con secciones también muestra los lectores que nombran, como los lectores con la
				etiqueta «vip», cada uno llamado {SAMPLE_FIRST_NAMES.es}: {SAMPLE_FIRST_NAMES.es} no tiene etiquetas ni está en ningún segmento.
				Cómo añadir nombres y campos a los contactos, al final de la lista, abre{" "}
				<Link href={getHelpHref("contacts", "fields")}>Añadir campos, paso a paso</Link>.
			</p>
			<FigureHelp
				src="/help/writing/preview.webp"
				alt="La vista previa del email tal como recibe Lena un número: su plan Pro, los 1.250 árboles que ha plantado y el día en que se apuntó, sacados de sus campos."
				caption="La vista previa como uno de tus contactos"
			/>
			<p>
				Enviar un email de prueba, en el mismo menú y en el paso de revisión, envía el borrador tal como está, con [Prueba] delante
				del asunto. Elige adónde va y como quién se lee:
			</p>
			<ul>
				<li>
					<strong>Para</strong>: tu propia dirección, para empezar. Escribe hasta {MAX_TEST_RECIPIENTS} direcciones, separadas por
					comas, como la de un compañero que lee cada número antes de que salga: cada una recibe su propio email. Guardar como mi
					dirección de prueba por defecto las guarda para tus próximas pruebas, aquí y en la{" "}
					<LinkApp href="/newsletters/welcome">página Email de bienvenida</LinkApp>.
				</li>
				<li>
					<strong>Ver como</strong>, opcional: empieza a escribir para encontrar uno de tus contactos activos, primero los más
					nuevos, cada uno con su foto. La prueba se lee entonces como la recibe esa persona, con su nombre, los valores de sus
					campos y sus <Link href={getHelpHref("writing", "sections")}>secciones</Link>. Esa persona no la recibe. Sin elegir a
					nadie, lleva todas las secciones que puede tener un email del número, y cada dirección se lee como {SAMPLE_FIRST_NAMES.es},
					o como ella misma si es uno de tus contactos.
				</li>
			</ul>
			<FigureHelp
				src="/help/writing/test-email.webp"
				alt="El formulario del email de prueba: Para con dos direcciones, Guardar como mis direcciones de prueba por defecto y Ver como con Lena elegida."
				caption="Un email de prueba, enviado como uno de tus contactos"
			/>
			<p>
				Nadie más lo recibe, y su enlace para darse de baja no da de baja a nadie.
				{isCloud() && " Cada dirección cuenta para los emails de tu plan."} Las direcciones de tu equipo, la tuya y las de quienes
				se han unido al <Link href={getHelpHref("team")}>equipo</Link> de la newsletter, reciben pruebas siempre que quieras. Los
				miembros les envían pruebas a ellas, y los administradores también a cualquier otra, hasta{" "}
				{formatNumber(OUTSIDE_TEST_ADDRESSES_PER_DAY * getSignupScale(null))} direcciones de fuera del equipo al día
				{isCloud() && " en Starter, más en los planes superiores"}, y cada una recibe {TESTS_PER_OUTSIDE_ADDRESS_PER_DAY} al día como
				mucho{isCloud() && `, o ${TESTS_PER_OUTSIDE_ADDRESS_IN_REVIEW} mientras revisamos tu cuenta`}. Una dirección que se dio de baja de tu newsletter, rebotó o se quejó no recibe pruebas. El paso de revisión te lo
				recuerda si no has enviado ninguna. Si llega a spam:{" "}
				<Link href={getHelpHref("deliverability", "test-in-spam")}>Cuando una prueba llega a spam</Link>
			</p>

			<h2 id="other">Duplicar, descartar y HTML</h2>
			<p>
				El menú <strong>⋯</strong> también duplica una campaña en un borrador nuevo, o descarta un borrador. Una campaña enviada no
				se puede cambiar, pero sí quitar de tu web. <Link href={getHelpHref("website", "remove-issue")}>Quitar un número</Link>
			</p>
			<p>
				Para empezar cada número con la misma estructura, guarda un borrador con sus secciones y tu despedida, y cópialo cada vez:
				Nueva y luego Copiar una campaña.
			</p>
			<p>
				Una campaña creada con la API o un asistente de IA puede ser un documento HTML entero. El dashboard muestra entonces su HTML
				para editarlo, y el <Link href={getHelpHref("writing", "footer")}>pie</Link> va al final. Para poner tu propio enlace para
				darse de baja, escribe <code>{UNSUBSCRIBE_PLACEHOLDER}</code> donde vaya: entonces el pie no se añade, así que pon también
				tu dirección postal en el HTML. <Link href={getHelpHref("api-and-ai")}>API y asistentes de IA</Link>
			</p>
			<p>
				Para añadir HTML a un número que escribes en el editor, usa un{" "}
				<Link href={getHelpHref("writing", "html")}>bloque HTML</Link>.
			</p>
			<p>
				Cuando termines, <Link href={getHelpHref("sending")}>envíalo o prográmalo</Link>.
			</p>
		</ArticleHelp>
	);
}
