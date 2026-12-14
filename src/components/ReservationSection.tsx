import React, { useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, RotateCcw } from 'lucide-react';
import { ReservationRow, ResolvedWebConfig } from '../types/mafia';
import {
  buildWhatsappUrl,
  createReservation,
  formatSpanishDate,
  hasActiveWhatsapp,
} from '../services/supabaseService';

interface ReservationSectionProps {
  config: ResolvedWebConfig;
}

const TIME_SLOTS = [
  '17:00',
  '17:30',
  '18:00',
  '18:30',
  '19:00',
  '19:30',
  '20:00',
  '20:30',
  '21:00',
  '21:30',
  '22:00',
];

const OCCASIONS = [
  'Cena casual',
  'Cumpleaños',
  'Aniversario',
  'Reunión empresarial',
  'Celebración familiar',
  'Otro motivo especial',
];

export const ReservationSection: React.FC<ReservationSectionProps> = ({ config }) => {
  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(todayIso);
  const [time, setTime] = useState('19:30');
  const [guests, setGuests] = useState('4');
  const [occasion, setOccasion] = useState('Cena casual');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmed, setConfirmed] = useState<ReservationRow | null>(null);

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (fullName.trim().length < 3) {
      nextErrors.fullName = 'Ingresa tu nombre completo.';
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      nextErrors.phone = 'Ingresa un teléfono de contacto válido (mínimo 10 dígitos).';
    }
    if (!date) {
      nextErrors.date = 'Selecciona una fecha para tu reserva.';
    }
    if (!time) {
      nextErrors.time = 'Selecciona una hora estimada.';
    }
    const guestCount = Number(guests);
    if (!Number.isFinite(guestCount) || guestCount < 1 || guestCount > 40) {
      nextErrors.guests = 'Indica entre 1 y 40 personas.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const combinedMotivo = notes.trim() ? `${occasion} — ${notes.trim()}` : occasion;
      const saved = await createReservation({
        nombre_cliente: fullName.trim(),
        telefono: phone.trim(),
        fecha: date,
        hora: time,
        personas: Number(guests),
        motivo: combinedMotivo,
      });
      setConfirmed(saved);
      setFullName('');
      setPhone('');
      setNotes('');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'No pudimos registrar tu reserva en este momento. Intenta nuevamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappEnabled = hasActiveWhatsapp(config.whatsapp_numero);
  const optionalWhatsappHref =
    confirmed && whatsappEnabled && config.whatsapp_numero
      ? buildWhatsappUrl(
          config.whatsapp_numero,
          [
            `*CONFIRMACIÓN DE RESERVA — ${config.brandName.toUpperCase()}*`,
            `Cliente: ${confirmed.nombre_cliente}`,
            `Teléfono: ${confirmed.telefono}`,
            `Fecha: ${formatSpanishDate(confirmed.fecha)}`,
            `Hora: ${confirmed.hora}`,
            `Personas: ${confirmed.personas}`,
            confirmed.motivo ? `Motivo: ${confirmed.motivo}` : null,
          ]
            .filter(Boolean)
            .join('\n')
        )
      : null;

  return (
    <section id="reservas" className="py-16 sm:py-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Editorial Intro Column */}
          <div className="lg:col-span-5">
            <p className="text-xs sm:text-sm font-medium text-[#A67B14] mb-2">
              Reservas de Mesa
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141414] leading-tight text-balance">
              Asegura tu mesa en Agustín Codazzi
            </h2>
            <p className="mt-4 text-base text-[#525252] leading-relaxed">
              Completa el formulario con los detalles de tu visita. Tu solicitud se registra en
              tiempo real en nuestro sistema de reservas para que nuestro equipo la confirme cuanto
              antes.
            </p>

            <div className="mt-8 pt-6 border-t border-[#E5E5E5] space-y-4 text-sm">
              <div>
                <p className="font-semibold text-[#141414]">Horarios de atención</p>
                <p className="text-[#525252] mt-0.5">{config.horarios}</p>
              </div>
              <div>
                <p className="font-semibold text-[#141414]">Ubicación</p>
                <p className="text-[#525252] mt-0.5">{config.address}</p>
              </div>
              <div>
                <p className="font-semibold text-[#141414]">Grupos mayores a 12 personas</p>
                <p className="text-[#525252] mt-0.5">
                  Indícalo en el campo de motivo especial para preparar tu mesa con anticipación.
                </p>
              </div>
            </div>
          </div>

          {/* Form / Confirmation Surface */}
          <div className="lg:col-span-7">
            <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-2xl p-6 sm:p-9 shadow-xs">
              {confirmed ? (
                <div className="space-y-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-[#A67B14] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-[#A67B14] mb-1">
                        Reserva registrada · Estado: Pendiente
                      </p>
                      <h3 className="font-editorial text-2xl font-semibold text-[#141414]">
                        ¡Recibimos tu solicitud de mesa!
                      </h3>
                      <p className="text-sm text-[#525252] mt-1.5">
                        Nuestro equipo en {config.brandName} revisará tu reserva y se pondrá en
                        contacto contigo para confirmarla.
                      </p>
                    </div>
                  </div>

                  <dl className="rounded-lg bg-[#FAF9F6] border border-[#E5E5E5] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <dt className="text-xs text-[#525252]">Cliente</dt>
                      <dd className="font-semibold text-[#141414] mt-0.5">
                        {confirmed.nombre_cliente}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#525252]">Teléfono</dt>
                      <dd className="font-semibold text-[#141414] mt-0.5 tabular-nums">
                        {confirmed.telefono}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#525252]">Fecha y hora</dt>
                      <dd className="font-semibold text-[#141414] mt-0.5 tabular-nums">
                        {formatSpanishDate(confirmed.fecha)} · {confirmed.hora}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#525252]">Comensales</dt>
                      <dd className="font-semibold text-[#141414] mt-0.5 tabular-nums">
                        {confirmed.personas} {confirmed.personas === 1 ? 'persona' : 'personas'}
                      </dd>
                    </div>
                    {confirmed.motivo && (
                      <div className="sm:col-span-2">
                        <dt className="text-xs text-[#525252]">Motivo / Notas</dt>
                        <dd className="text-[#141414] mt-0.5">{confirmed.motivo}</dd>
                      </div>
                    )}
                  </dl>

                  <div className="flex flex-wrap items-center gap-3">
                    {optionalWhatsappHref && (
                      <a
                        href={optionalWhatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] transition-colors whitespace-nowrap"
                      >
                        <span>Notificar también por WhatsApp</span>
                        <ExternalLink className="w-4 h-4 text-[#C8961E]" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => setConfirmed(null)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-md border border-[#E5E5E5] bg-[#FFFFFF] text-sm font-medium text-[#141414] hover:border-[#C8961E] transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4 text-[#C8961E]" />
                      <span>Hacer otra reserva</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]"
                    >
                      {submitError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="res-name"
                        className="block text-sm font-medium text-[#141414] mb-1.5"
                      >
                        Nombre completo
                      </label>
                      <input
                        id="res-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
                        }}
                        placeholder="Ej. María Camila Quintero"
                        className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] placeholder:text-[#525252]/60 focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] transition-colors"
                      />
                      {errors.fullName && (
                        <p className="mt-1 text-xs text-[#DC2626]">{errors.fullName}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="res-whatsapp"
                        className="block text-sm font-medium text-[#141414] mb-1.5"
                      >
                        Teléfono / WhatsApp
                      </label>
                      <input
                        id="res-whatsapp"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
                        }}
                        placeholder="Ej. 300 123 4567"
                        className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] placeholder:text-[#525252]/60 focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] transition-colors tabular-nums"
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs text-[#DC2626]">{errors.phone}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div>
                      <label
                        htmlFor="res-date"
                        className="block text-sm font-medium text-[#141414] mb-1.5"
                      >
                        Fecha
                      </label>
                      <input
                        id="res-date"
                        type="date"
                        min={todayIso}
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] transition-colors tabular-nums"
                      />
                      {errors.date && <p className="mt-1 text-xs text-[#DC2626]">{errors.date}</p>}
                    </div>

                    <div>
                      <label
                        htmlFor="res-time"
                        className="block text-sm font-medium text-[#141414] mb-1.5"
                      >
                        Hora
                      </label>
                      <select
                        id="res-time"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] transition-colors tabular-nums"
                      >
                        {TIME_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="res-guests"
                        className="block text-sm font-medium text-[#141414] mb-1.5"
                      >
                        Personas
                      </label>
                      <input
                        id="res-guests"
                        type="number"
                        min={1}
                        max={40}
                        required
                        value={guests}
                        onChange={(e) => setGuests(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] transition-colors tabular-nums"
                      />
                      {errors.guests && (
                        <p className="mt-1 text-xs text-[#DC2626]">{errors.guests}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="res-occasion"
                      className="block text-sm font-medium text-[#141414] mb-1.5"
                    >
                      Motivo especial
                    </label>
                    <select
                      id="res-occasion"
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] transition-colors"
                    >
                      {OCCASIONS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="res-notes"
                      className="block text-sm font-medium text-[#141414] mb-1.5"
                    >
                      Notas o preferencias (opcional)
                    </label>
                    <textarea
                      id="res-notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Silla infantil, decoración sencilla, alergias alimentarias..."
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] placeholder:text-[#525252]/60 focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] transition-colors resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8961E] focus-visible:ring-offset-2"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin text-[#C8961E]" />}
                    <span>{submitting ? 'Registrando reserva...' : 'Confirmar solicitud de mesa'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
