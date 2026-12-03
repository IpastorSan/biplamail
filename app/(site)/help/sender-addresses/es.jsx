import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import LinkApp from "@/components/LinkApp";
import { getArchiveCnameTarget, getSharedDomain, isCloud } from "@/lib/config";
import { getHelpHref } from "@/lib/help";

export default function SenderAddressesEs() {
	const sharedDomain = getSharedDomain();
	const hasOwnHost = Boolean(getArchiveCnameTarget());

	return (
		<ArticleHelp slug="sender-addresses">
			{sharedDomain && (
				<>
					<h2 id="shared-address">La dirección compartida</h2>
					<p>
						Cada newsletter puede enviar desde una dirección hecha con su slug, como{" "}
						<code>hello@tu-newsletter.{sharedDomain}</code>, sin configurar nada: los registros que demuestran que tus emails
						salen de ti (DKIM, SPF y DMARC) se publican por ti.
						{isCloud() && " Se configura al empezar tu plan, en unos minutos."} Tu web vive en el mismo nombre,{" "}
						<code>tu-newsletter.{sharedDomain}</code>.
					</p>
					<p>
						La dirección depende del slug de tu newsletter, así que si cambias el slug, cambia con él. Las respuestas van al{" "}
						<Link href={getHelpHref("writing", "author")}>autor</Link> del número, y las respuestas a los emails propios de tu
						newsletter, al autor por defecto que eliges en la <LinkApp href="/newsletters/sender">página Remitente</LinkApp>. Hasta
						que añadas uno, van al email de tu cuenta o a la dirección de respuesta que pusiste antes de que hubiera autores.
						Puedes quedarte con esta dirección todo el tiempo que quieras: la <LinkApp href="/domains">página Dominios</LinkApp> la
						muestra en uso hasta que cambies.
					</p>
					<p>
						Mientras una newsletter envía desde ella, el <LinkApp href="/">resumen</LinkApp> y el paso de envío de una campaña
						muestran una nota breve con tu siguiente paso hacia tu propio dominio: añadir uno, terminar de verificarlo o enviar
						desde él cuando esté verificado. Si cierras la nota, queda cerrada para esa newsletter hasta el siguiente paso. Nunca
						detiene un envío.
					</p>
				</>
			)}

			<h2 id="own-domain">Tu propio dominio</h2>
			<p>
				{sharedDomain
					? "Enviar desde una dirección de tu propio dominio es opcional. Así, tu dominio aparece en la dirección del remitente y se gana su propia reputación ante las bandejas de entrada."
					: "Enviar desde una dirección de tu propio dominio pone tu dominio en la dirección del remitente y le da su propia reputación ante las bandejas de entrada."}{" "}
				En la{" "}
				<LinkApp href="/domains">página Dominios</LinkApp>, en Añade tu dominio, escribe el dominio y el nombre de la dirección,
				lo que va antes de la @.
				{isCloud() && " Para añadir un dominio necesitas un plan."}
				{hasOwnHost && (
					<>
						{" "}
						Tu web se pone en tu propio dominio por separado, desde sus ajustes:{" "}
						<Link href={getHelpHref("website", "own-domain")}>Tu propio dominio</Link>
					</>
				)}
			</p>
			<p>
				Un dominio solo puede estar en una cuenta. Si el tuyo ya está cogido, la <LinkApp href="/domains">página Dominios</LinkApp>{" "}
				te lo dice: añade en su lugar un subdominio, como <code>mail.example.com</code>, u otro dominio.
			</p>
			<p>
				Después, la página muestra los registros DNS que tienes que añadir donde gestionas tu dominio (tu registrador o tu
				proveedor de DNS):
			</p>
			<ol>
				<li>
					<strong>Firma (DKIM)</strong>: demuestra que los emails salen de ti.
				</li>
				<li>
					<strong>Return path</strong>: los rebotes vuelven a un subdominio tuyo, así que SPF pasa para tu dominio.
				</li>
				<li>
					<strong>DMARC</strong>: indica a las bandejas de entrada qué hacer con los emails que no pasan las comprobaciones. Gmail y
					Yahoo lo exigen a quien envía de forma masiva. Empieza con <code>p=none</code> y pasa a <code>p=quarantine</code> cuando
					tus informes estén limpios. Un registro en el dominio que registraste cubre también sus subdominios: para{" "}
					<code>news.example.com</code>, la página dice Encontrado en <code>example.com</code>.
				</li>
			</ol>
			<p>
				Copia cada host y cada valor con su botón. Si tu proveedor de DNS te pide el nombre completo en lugar del host, la página
				te lo muestra. Los cambios de DNS pueden tardar unas horas: haz clic en Comprobar ahora para volver a mirar, y cada
				registro te dice cuándo se ha encontrado. Cuando están todos, los registros se recogen bajo Registros DNS, para que lo
				primero sea enviar desde el dominio: haz clic ahí para verlos de nuevo.
			</p>
			<p>
				Si tu DNS está en Cloudflare, pon cada registro en Solo DNS, con la nube gris. Cloudflare activa su proxy en cada registro
				CNAME nuevo, con la nube naranja, y el proxy oculta adónde apunta el registro: las bandejas de entrada no pueden comprobar
				tus emails y acaban en spam. La página Dominios te avisa cuando un registro está detrás de un proxy.
			</p>

			<h2 id="dns-checks">Cuando un registro cambia</h2>
			<p>
				Tu proveedor de email comprueba tus registros para verificar el dominio, y puede que no se entere si alguno cambia más
				tarde. Por eso Biplamail también los revisa: cuando haces clic en Comprobar ahora, cada día una vez verificado el dominio,
				y antes de un email de prueba o de un envío si no los ha mirado en la última hora.
			</p>
			<p>
				Un registro que ha desaparecido, que ya no coincide o que está detrás de un proxy impide que el dominio envíe, porque sus
				emails no pasarían las comprobaciones y acabarían en spam. La <LinkApp href="/domains">página Dominios</LinkApp> te dice
				qué registro es y cómo arreglarlo, un email de prueba desde ese dominio te dice lo mismo, una campaña que envía desde él se
				pausa y recibes un email. Arregla el registro, haz clic en Comprobar ahora y reanuda la campaña desde su página.
			</p>

			<h2 id="switch">Pasarte a tu dominio</h2>
			<p>
				Cuando el dominio está verificado, su tarjeta en la <LinkApp href="/domains">página Dominios</LinkApp> te permite enviar la
				newsletter abierta desde una dirección de ese dominio. Tus siguientes emails salen desde esa dirección.
			</p>
			<p>
				También puedes cambiarlo desde los <LinkApp href="/newsletters/sender">ajustes del remitente</LinkApp> de la newsletter:
				elige el dominio en el campo Email del remitente y guarda. Cuando un dominio está verificado, la página Dominios muestra
				cada newsletter que sigue enviando desde la dirección compartida, con un botón Editar remitente: como la nota del resumen,
				abre esos ajustes con el dominio ya elegido. La tarjeta de cada dominio muestra las newsletters que envían desde él, con
				un enlace a sus ajustes del remitente.
			</p>
			<p>
				Cuando un dominio está verificado, la página Dominios también enlaza a Google Postmaster Tools, donde ves cómo valora Gmail
				tu dominio.
			</p>

			<h2 id="remove">Quitar un dominio</h2>
			<p>
				Si quitas un dominio, las newsletters que lo usan dejan de enviar hasta que pasen a otra dirección. No se puede quitar
				mientras una campaña suya se está enviando, está en pausa o está programada. Si vuelves a añadir el dominio más adelante,
				necesitará registros DNS nuevos.
			</p>
			<p>
				Los rebotes, las quejas y cómo afectan a tus envíos se explican en{" "}
				<Link href={getHelpHref("deliverability")}>Rebotes, quejas y pausas</Link>.
			</p>
		</ArticleHelp>
	);
}
