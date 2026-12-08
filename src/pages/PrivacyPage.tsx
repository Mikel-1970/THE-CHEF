import { Link } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { isPrivacyNoticeApproved, isRegistrationOpen, MINIMUM_REGISTRATION_AGE, privacyConfig } from '../config/privacy';
import '../entry-flow.css';
import './PrivacyPage.css';

export function PrivacyPage() {
  const ready = isPrivacyNoticeApproved();
  const registrationOpen = isRegistrationOpen();
  const rightsEmail = privacyConfig.rightsEmail?.trim();
  const hasRightsEmail = !!rightsEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rightsEmail);
  const hasControllerDetails = !!(privacyConfig.controllerName || privacyConfig.taxId || privacyConfig.address || hasRightsEmail);

  return (
    <main className="privacy-page">
      <article className="privacy-document" aria-labelledby="privacy-title">
        <header>
          <BrandMark />
          <Link to="/" className="secondary-button">Volver a ¡A la mesa!</Link>
          <h1 id="privacy-title">Tu privacidad en ¡A la mesa!</h1>
          <p>Qué información utiliza la app, para qué sirve y cómo puedes gestionarla.</p>
        </header>

        {!registrationOpen && (
          <aside className="privacy-pending" aria-labelledby="privacy-registration-title">
            <h2 id="privacy-registration-title">Registro temporalmente pausado</h2>
            <p>El formulario de nuevas cuentas está desactivado. Si ya tienes cuenta, puedes iniciar sesión o recuperar el acceso.</p>
            {!ready && <p>Antes de reabrir el registro, confirmaremos el responsable y su contacto, las bases de cada tratamiento, la conservación y las garantías de los proveedores. Esta página explica el funcionamiento actual; esos datos legales todavía no están aprobados.</p>}
            {ready && <p>Publicar la información de privacidad no abre automáticamente las altas. La reapertura requiere confirmar también las condiciones de uso y el acceso al servicio.</p>}
          </aside>
        )}

        <section aria-labelledby="privacy-controller-title">
          <h2 id="privacy-controller-title">Responsable y contacto</h2>
          {hasControllerDetails ? (
            <dl>
              {privacyConfig.controllerName && <><dt>Responsable</dt><dd>{privacyConfig.controllerName}</dd></>}
              {privacyConfig.taxId && <><dt>NIF</dt><dd>{privacyConfig.taxId}</dd></>}
              {privacyConfig.address && <><dt>Domicilio</dt><dd>{privacyConfig.address}</dd></>}
              {hasRightsEmail && <><dt>Contacto de privacidad</dt><dd><a href={`mailto:${rightsEmail}`}>{rightsEmail}</a></dd></>}
            </dl>
          ) : <p>La identidad del responsable y el contacto para ejercer tus derechos están pendientes de confirmar. Los publicaremos aquí antes de reabrir el registro.</p>}
          <p>La edad mínima establecida para utilizar ¡A la mesa! es de {MINIMUM_REGISTRATION_AGE} años.</p>
        </section>

        <section aria-labelledby="privacy-data-title">
          <h2 id="privacy-data-title">Qué datos se utilizan</h2>
          <ul className="privacy-data-list">
            <li><strong>Cuenta y perfil.</strong> El correo y la contraseña permiten crear la cuenta, entrar y recuperar el acceso mediante Supabase. El nombre visible y el avatar personalizan tu perfil.</li>
            <li><strong>Tu cocina.</strong> Las recetas, favoritos, historial, búsquedas, preferencias, lista de compra y fotografías se asocian a tu cuenta para guardarlos y sincronizarlos entre dispositivos.</li>
            <li><strong>Funciones de inteligencia artificial.</strong> Cuando solicitas propuestas, recetas, importaciones asistidas o una valoración visual, se envían los textos, preferencias o imágenes utilizados en esa petición a OpenAI a través de los servicios de la app.</li>
            <li><strong>Dictado.</strong> Al utilizarlo, el audio se envía a OpenAI para transcribirlo; el texto vuelve al formulario correspondiente. Puedes escribir manualmente. El permiso de micrófono se gestiona en el navegador o dispositivo.</li>
            <li><strong>Encuesta beta.</strong> Las respuestas se guardan asociadas a tu cuenta para revisar la experiencia. La administración puede consultar las respuestas junto con el nombre y correo de esa cuenta. Si eliges comentar por correo, la app prepara el mensaje y tú decides si lo envías desde tu aplicación de correo.</li>
            <li><strong>Funcionamiento y límites de uso.</strong> La app utiliza datos de cuenta y registros de actividad de IA para gestionar el acceso beta, las cuotas y las incidencias del servicio.</li>
          </ul>
          <p>Las fotos, el dictado y las exclusiones alimentarias no son necesarios para crear una cuenta. Evita incluir datos personales de otras personas en textos, imágenes o grabaciones.</p>
        </section>

        <section aria-labelledby="privacy-health-title">
          <h2 id="privacy-health-title">Preferencias y datos de salud</h2>
          <p>Las exclusiones de ingredientes son opcionales. Una preferencia culinaria no es necesariamente un dato de salud, pero una alergia, una intolerancia o un diagnóstico pueden revelar esa información. No necesitas explicar un motivo médico para elegir ingredientes.</p>
          {!ready && <p>Mientras se completan las condiciones específicas de este tratamiento, evita introducir diagnósticos u otra información de salud.</p>}
          <p>Las propuestas de la app no acreditan que una receta sea segura para una alergia ni sustituyen el asesoramiento sanitario.</p>
        </section>

        <section aria-labelledby="privacy-providers-title">
          <h2 id="privacy-providers-title">Servicios que intervienen</h2>
          <p>Supabase gestiona la autenticación, la base de datos, la sincronización y el almacenamiento de fotografías. OpenAI atiende las funciones de IA y transcripción que solicitas. Sites de OpenAI aloja y entrega la web a tu navegador. Al importar un enlace, los servicios de la app acceden al sitio de origen para recuperar su contenido.</p>
          <p>La región de la base de datos no determina por sí sola todos los lugares donde los proveedores pueden tratar información. Desactivar el almacenamiento ordinario de una respuesta de IA tampoco equivale a eliminar todos los registros del proveedor.</p>
          {ready && <><h3>Transferencias y garantías</h3><p className="privacy-config-text">{privacyConfig.internationalTransfers}</p></>}
        </section>

        {ready && (
          <section aria-labelledby="privacy-bases-title">
            <h2 id="privacy-bases-title">Finalidades y bases jurídicas</h2>
            <p className="privacy-config-text">{privacyConfig.legalBases}</p>
          </section>
        )}

        <section aria-labelledby="privacy-retention-title">
          <h2 id="privacy-retention-title">Conservación y copias</h2>
          {ready && <p className="privacy-config-text">{privacyConfig.retention}</p>}
          <p>La app mantiene información en la nube y copias en el navegador para la sesión, las preferencias, las recetas, las fotos y los cambios pendientes de sincronizar. También puede conservar copias de recuperación ante conflictos de sincronización.</p>
          <p>Desde Ajustes puedes preparar una copia de los datos locales de tu cuenta y eliminar sus copias de este navegador. Esa acción cierra la sesión en este dispositivo; no elimina la cuenta, los datos de la nube ni las copias de otros dispositivos. Los archivos que descargues quedan bajo tu control.</p>
          <p>Los plazos del proveedor y sus copias de seguridad se deben distinguir del borrado de una cuenta y de la limpieza de este dispositivo.</p>
        </section>

        <section aria-labelledby="privacy-rights-title">
          <h2 id="privacy-rights-title">Tus derechos</h2>
          <p>Puedes solicitar acceso, rectificación, supresión, limitación, oposición o portabilidad cuando corresponda. Si un tratamiento se basa en tu consentimiento, puedes retirarlo sin afectar a su licitud anterior.</p>
          {hasRightsEmail
            ? <p>Para ejercerlos, escribe a <a href={`mailto:${rightsEmail}`}>{rightsEmail}</a> e indica qué necesitas y la cuenta a la que se refiere la solicitud. La limpieza de este dispositivo no sustituye una solicitud de supresión de la cuenta.</p>
            : <p>El contacto específico para estas solicitudes se publicará en el apartado «Responsable y contacto»; todavía está pendiente de confirmar. La limpieza de este dispositivo no sustituye una solicitud de supresión de la cuenta.</p>}
          <p>Puedes consultar tus derechos y cómo presentar una reclamación en la <a href="https://www.aepd.es/derechos-y-deberes/conoce-tus-derechos" target="_blank" rel="noreferrer">Agencia Española de Protección de Datos</a>.</p>
        </section>

        {ready && <footer><p>Información aprobada el <time dateTime={privacyConfig.approvedAt || undefined}>{privacyConfig.approvedAt?.slice(0, 10)}</time>.</p></footer>}
      </article>
    </main>
  );
}
