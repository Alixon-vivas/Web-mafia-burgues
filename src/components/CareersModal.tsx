import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Briefcase, CheckCircle2, Loader2, Mail, RotateCcw, X } from 'lucide-react';
import { JobApplicationRow, JobRoleOption, ResolvedWebConfig } from '../types/mafia';
import { createJobApplication, isValidEmail } from '../services/supabaseService';

interface CareersModalProps {
  isOpen: boolean;
  config: ResolvedWebConfig;
  onClose: () => void;
}

const JOB_ROLES: JobRoleOption[] = [
  'Cocina / Parrilla',
  'Mesero / Atención',
  'Domiciliario',
  'Caja / Administración',
];

const AVAILABILITY_OPTIONS = [
  'Tiempo completo',
  'Medio tiempo (tardes y noches)',
  'Fines de semana y festivos',
  'Disponibilidad inmediata / flexible',
];

export const CareersModal: React.FC<CareersModalProps> = ({ isOpen, config, onClose }) => {
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [cargo, setCargo] = useState<JobRoleOption>('Cocina / Parrilla');
  const [experiencia, setExperiencia] = useState('');
  const [disponibilidad, setDisponibilidad] = useState(AVAILABILITY_OPTIONS[0]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState<JobApplicationRow | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setSubmitError('');
      setErrors({});
      return;
    }
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (nombre.trim().length < 3) {
      next.nombre = 'Ingresa tu nombre completo.';
    }
    const cleanPhone = telefono.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      next.telefono = 'Ingresa un teléfono o WhatsApp válido (mínimo 10 dígitos).';
    }
    if (experiencia.trim().length < 5) {
      next.experiencia = 'Cuéntanos brevemente tu experiencia o motivación.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const saved = await createJobApplication({
        nombre,
        telefono,
        cargo,
        experiencia,
        disponibilidad,
      });
      setSubmitted(saved);
      setNombre('');
      setTelefono('');
      setExperiencia('');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'No pudimos registrar tu postulación en este momento. Intenta nuevamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const hasValidCareerEmail = isValidEmail(config.email_empleo);
  const mailtoHref =
    submitted && hasValidCareerEmail && config.email_empleo
      ? `mailto:${encodeURIComponent(config.email_empleo.trim())}?subject=${encodeURIComponent(
          `Postulación Mafia Burger - ${submitted.cargo} - ${submitted.nombre}`
        )}&body=${encodeURIComponent(
          `Hola equipo de ${config.brandName},\n\nAdjunto mi Hoja de Vida (CV) en PDF para la vacante de ${submitted.cargo}.\n\nNombre: ${submitted.nombre}\nTeléfono: ${submitted.telefono}\nDisponibilidad: ${submitted.disponibilidad || ''}\n\nQuedo atento(a).`
        )}`
      : null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="careers-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#141414]/65 backdrop-blur-xs"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 bg-[#FFFFFF] border border-[#E5E5E5] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E5E5E5]">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-md bg-[#FAF9F6] border border-[#E5E5E5] flex items-center justify-center">
                  <Briefcase className="w-4 h-4 text-[#C8961E]" />
                </span>
                <div>
                  <p className="text-xs font-medium text-[#A67B14]">Oportunidad Laboral</p>
                  <h2
                    id="careers-modal-title"
                    className="font-editorial text-lg sm:text-xl font-semibold text-[#141414]"
                  >
                    Trabaja con Nosotros
                  </h2>
                </div>
              </div>
              <button
                type="button"
                aria-label="Cerrar formulario laboral"
                onClick={onClose}
                className="inline-flex items-center justify-center w-10 h-10 rounded-md text-[#141414] hover:bg-[#FAF9F6] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-8">
              {submitted ? (
                <div className="space-y-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-[#A67B14] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-[#A67B14]">Postulación registrada</p>
                      <h3 className="font-editorial text-2xl font-semibold text-[#141414] mt-0.5">
                        ¡Gracias por postularte a {config.brandName}!
                      </h3>
                      <p className="text-sm text-[#525252] mt-1.5 leading-relaxed">
                        Recibimos tus datos para el cargo de{' '}
                        <strong className="text-[#141414]">{submitted.cargo}</strong>. Nuestro
                        equipo revisará tu perfil y se comunicará contigo muy pronto.
                      </p>
                    </div>
                  </div>

                  <dl className="rounded-lg bg-[#FAF9F6] border border-[#E5E5E5] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <dt className="text-xs text-[#525252]">Aspirante</dt>
                      <dd className="font-semibold text-[#141414] mt-0.5">{submitted.nombre}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#525252]">Teléfono / WhatsApp</dt>
                      <dd className="font-semibold text-[#141414] mt-0.5 tabular-nums">
                        {submitted.telefono}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#525252]">Cargo</dt>
                      <dd className="font-semibold text-[#141414] mt-0.5">{submitted.cargo}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#525252]">Disponibilidad</dt>
                      <dd className="font-semibold text-[#141414] mt-0.5">
                        {submitted.disponibilidad}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap items-center gap-3">
                    {mailtoHref && (
                      <a
                        href={mailtoHref}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] transition-colors whitespace-nowrap"
                      >
                        <Mail className="w-4 h-4 text-[#C8961E]" />
                        <span>Enviar Hoja de Vida (PDF) por correo</span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => setSubmitted(null)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-md border border-[#E5E5E5] bg-[#FFFFFF] text-sm font-medium text-[#141414] hover:border-[#C8961E] transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4 text-[#C8961E]" />
                      <span>Nueva postulación</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <p className="text-sm text-[#525252] leading-relaxed">
                    Buscamos personas apasionadas por la cocina artesanal, el servicio atento y el
                    trabajo en equipo en Agustín Codazzi. Completa tu perfil y nos pondremos en
                    contacto contigo.
                  </p>

                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#DC2626]"
                    >
                      {submitError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="career-name"
                        className="block text-xs font-medium text-[#141414] mb-1.5"
                      >
                        Nombre completo
                      </label>
                      <input
                        id="career-name"
                        type="text"
                        required
                        value={nombre}
                        onChange={(e) => {
                          setNombre(e.target.value);
                          if (errors.nombre) setErrors((prev) => ({ ...prev, nombre: '' }));
                        }}
                        placeholder="Ej. Andrés Felipe Mendoza"
                        className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                      />
                      {errors.nombre && (
                        <p className="mt-1 text-xs text-[#DC2626]">{errors.nombre}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="career-phone"
                        className="block text-xs font-medium text-[#141414] mb-1.5"
                      >
                        Teléfono / WhatsApp
                      </label>
                      <input
                        id="career-phone"
                        type="tel"
                        required
                        value={telefono}
                        onChange={(e) => {
                          setTelefono(e.target.value);
                          if (errors.telefono) setErrors((prev) => ({ ...prev, telefono: '' }));
                        }}
                        placeholder="Ej. 301 555 8899"
                        className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] tabular-nums focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                      />
                      {errors.telefono && (
                        <p className="mt-1 text-xs text-[#DC2626]">{errors.telefono}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-[#141414] mb-1.5">
                      Cargo al que aspiras
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {JOB_ROLES.map((role) => {
                        const active = cargo === role;
                        return (
                          <button
                            key={role}
                            type="button"
                            onClick={() => setCargo(role)}
                            className={`text-left px-3.5 py-2.5 rounded-md border text-sm font-medium transition-colors ${
                              active
                                ? 'bg-[#141414] text-[#FAF9F6] border-[#141414]'
                                : 'bg-[#FAF9F6] text-[#141414] border-[#E5E5E5] hover:border-[#C8961E]'
                            }`}
                          >
                            {role}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="career-availability"
                      className="block text-xs font-medium text-[#141414] mb-1.5"
                    >
                      Disponibilidad horaria
                    </label>
                    <select
                      id="career-availability"
                      value={disponibilidad}
                      onChange={(e) => setDisponibilidad(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF]"
                    >
                      {AVAILABILITY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="career-experience"
                      className="block text-xs font-medium text-[#141414] mb-1.5"
                    >
                      Experiencia previa
                    </label>
                    <textarea
                      id="career-experience"
                      rows={3}
                      required
                      value={experiencia}
                      onChange={(e) => {
                        setExperiencia(e.target.value);
                        if (errors.experiencia) setErrors((prev) => ({ ...prev, experiencia: '' }));
                      }}
                      placeholder="Cuéntanos dónde has trabajado, habilidades en cocina/atención o por qué quieres unirte al equipo..."
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#E5E5E5] bg-[#FAF9F6] text-sm text-[#141414] focus:outline-none focus:border-[#C8961E] focus:bg-[#FFFFFF] resize-none"
                    />
                    {errors.experiencia && (
                      <p className="mt-1 text-xs text-[#DC2626]">{errors.experiencia}</p>
                    )}
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-3 text-sm font-medium text-[#525252] hover:text-[#141414]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-[#141414] text-[#FAF9F6] text-sm font-semibold hover:bg-[#2A2A2A] disabled:opacity-60 transition-colors"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin text-[#C8961E]" />}
                      <span>{submitting ? 'Enviando postulación...' : 'Enviar postulación'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
