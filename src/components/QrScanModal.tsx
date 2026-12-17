import React, { useEffect, useState } from 'react';
import {
  X,
  QrCode,
  Droplet,
  AlertCircle,
  Pill,
  HeartHandshake,
  PhoneCall,
  PhoneOff,
  MapPin,
  CheckCheck,
  ShieldAlert,
  Link2,
} from 'lucide-react';
import { apiRequest, AuthUser, PublicQrPayload } from '../utils/api';

interface QrScanModalProps {
  qrCode: string | null;
  onClose: () => void;
  authToken: string | null;
  authUser: AuthUser | null;
  onRequestClaimWithLogin: (code: string) => void;
  onClaimedSuccess: () => void;
}

export const QrScanModal: React.FC<QrScanModalProps> = ({
  qrCode,
  onClose,
  authToken,
  authUser,
  onRequestClaimWithLogin,
  onClaimedSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [payload, setPayload] = useState<PublicQrPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [callActive, setCallActive] = useState(false);
  const [whatsappSent, setWhatsappSent] = useState(false);

  useEffect(() => {
    if (!qrCode) return;
    setLoading(true);
    setError(null);
    setCallActive(false);
    setWhatsappSent(false);
    apiRequest<PublicQrPayload>(`/api/qr/${encodeURIComponent(qrCode)}`)
      .then(setPayload)
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Error al consultar QR.')
      )
      .finally(() => setLoading(false));
  }, [qrCode]);

  if (!qrCode) return null;

  const handleClaimNow = async () => {
    if (!authToken || !authUser) {
      onRequestClaimWithLogin(qrCode);
      return;
    }
    setClaiming(true);
    setError(null);
    try {
      await apiRequest('/api/account/claim-wristband', {
        method: 'POST',
        token: authToken,
        body: { code: qrCode },
      });
      onClaimedSuccess();
      const refreshed = await apiRequest<PublicQrPayload>(
        `/api/qr/${encodeURIComponent(qrCode)}`
      );
      setPayload(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo vincular.');
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2540]/70 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Escaneo QR ${qrCode}`}
    >
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#CFE0FF] shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-5 py-4 bg-[#0057FF] text-white">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5" />
            <div>
              <p className="text-xs font-medium text-[#D6E6FF]">Escaneo en vivo</p>
              <p className="font-mono text-sm font-extrabold">{qrCode}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista QR"
            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {loading ? (
            <div className="py-12 text-center text-sm font-medium text-[#4A678C]">
              Consultando identificador de pulsera...
            </div>
          ) : error ? (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
              {error}
            </div>
          ) : !payload?.found ? (
            <div className="text-center space-y-3 py-6">
              <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
              <h3 className="text-lg font-extrabold text-[#0A2540]">
                Código no encontrado
              </h3>
              <p className="text-sm text-[#3B5575]">
                El código <span className="font-mono font-bold">{qrCode}</span> no
                pertenece a un lote registrado en el sistema.
              </p>
            </div>
          ) : payload.status === 'unassigned' ? (
            <div className="text-center space-y-4 py-4">
              <div className="w-14 h-14 rounded-2xl bg-[#E8F1FF] text-[#0057FF] flex items-center justify-center mx-auto">
                <Link2 className="w-7 h-7" />
              </div>
              <div>
                <p className="font-mono text-xs font-bold text-[#0057FF]">
                  PULSERA IMPRESA DISPONIBLE
                </p>
                <h3 className="mt-1 text-xl font-extrabold text-[#0A2540]">
                  Pulsera lista para activar
                </h3>
                <p className="mt-2 text-sm text-[#3B5575] leading-relaxed">
                  Esta pulsera ya está impresa y lista, pero aún no tiene un usuario
                  asignado. Vincúlala a tu cuenta para completar la ficha médica.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClaimNow}
                disabled={claiming}
                className="w-full py-3 px-5 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                {claiming
                  ? 'Vinculando...'
                  : authUser
                  ? `Vincular a @${authUser.username}`
                  : 'Iniciar sesión / registrarme para activar'}
              </button>
            </div>
          ) : payload.status === 'paused' ? (
            <div className="text-center space-y-3 py-6">
              <ShieldAlert className="w-10 h-10 text-[#0A2540] mx-auto" />
              <h3 className="text-lg font-extrabold text-[#0A2540]">
                Pulsera pausada por el titular
              </h3>
              <p className="text-sm text-[#3B5575]">
                La información médica asociada a {payload.code} fue suspendida
                temporalmente por su propietario.
              </p>
            </div>
          ) : payload.status === 'subscription_inactive' ? (
            <div className="text-center space-y-3 py-6">
              <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
              <h3 className="text-lg font-extrabold text-[#0A2540]">
                Suscripción pendiente o vencida
              </h3>
              <p className="text-sm text-[#3B5575]">
                Esta pulsera ya está asignada, pero el titular debe activar o renovar su
                plan mensual/periódico desde su panel para mostrar la hoja de emergencia.
              </p>
            </div>
          ) : payload.profile ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#DCE8FF]">
                <div>
                  <h3 className="text-xl font-extrabold text-[#0A2540]">
                    {payload.profile.fullName || 'Titular HelpMeNow'}
                  </h3>
                  <p className="text-xs text-[#3B5575] mt-0.5">
                    {[
                      payload.profile.age > 0 ? `${payload.profile.age} años` : '',
                      payload.profile.conditionSummary,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Ficha médica en proceso de registro'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F4F8FF] border border-[#BFD6FF] px-3 py-1.5 text-center shrink-0">
                  <span className="flex items-center justify-center gap-1 text-[10px] font-bold text-[#0057FF]">
                    <Droplet className="w-3 h-3" />
                    Grupo
                  </span>
                  <span className="font-mono text-base font-extrabold text-[#0A2540]">
                    {payload.profile.bloodType || '—'}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-[#F4F8FF] border border-[#DCE8FF] p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#0057FF]">
                  <AlertCircle className="w-4 h-4" />
                  <span>Alergias</span>
                </p>
                <p className="mt-1 text-xs text-[#0A2540] font-medium">
                  {payload.profile.allergies.length > 0
                    ? payload.profile.allergies.join(' · ')
                    : 'Sin alergias registradas'}
                </p>
              </div>

              <div className="rounded-xl bg-[#F4F8FF] border border-[#DCE8FF] p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#0057FF]">
                  <Pill className="w-4 h-4" />
                  <span>Medicación actual</span>
                </p>
                <p className="mt-1 text-xs text-[#284263]">
                  {payload.profile.medications.length > 0
                    ? payload.profile.medications.join(' · ')
                    : 'Sin medicación registrada'}
                </p>
              </div>

              {payload.profile.calmProtocol.length > 0 && (
                <div className="rounded-xl bg-[#E8F1FF] border border-[#BFD6FF] p-3">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#0A2540]">
                    <HeartHandshake className="w-4 h-4 text-[#0057FF]" />
                    <span>Pautas de trato tranquilo</span>
                  </p>
                  <ul className="mt-1 space-y-1 text-xs text-[#1E3A5F]">
                    {payload.profile.calmProtocol.map((step) => (
                      <li key={step}>· {step}</li>
                    ))}
                  </ul>
                </div>
              )}

              {payload.profile.emergencyContactName || payload.profile.emergencyPhone ? (
                callActive ? (
                  <div className="rounded-xl bg-[#0A2540] text-white p-3.5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold">
                        Llamando a {payload.profile.emergencyContactName || 'contacto de emergencia'}
                      </p>
                      <p className="font-mono text-xs text-[#99C2FF]">
                        {payload.profile.emergencyPhone || 'Teléfono de emergencia'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCallActive(false)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white text-[#0A2540] text-xs font-bold cursor-pointer"
                    >
                      <PhoneOff className="w-3.5 h-3.5" />
                      <span>Colgar</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setCallActive(true)}
                      className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#0057FF] hover:bg-[#0046D1] text-white text-xs font-bold cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <PhoneCall className="w-4 h-4" />
                        <span>
                          Llamar a {payload.profile.emergencyContactName || 'contacto familiar'}
                        </span>
                      </span>
                      <span className="font-mono">{payload.profile.emergencyPhone}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setWhatsappSent(true)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#9BBDF5] hover:border-[#0057FF] text-xs font-bold text-[#0A2540] cursor-pointer"
                    >
                      {whatsappSent ? (
                        <>
                          <CheckCheck className="w-4 h-4 text-emerald-600" />
                          <span>Ubicación enviada por WhatsApp al familiar</span>
                        </>
                      ) : (
                        <>
                          <MapPin className="w-4 h-4 text-[#0057FF]" />
                          <span>Enviar punto GPS por WhatsApp</span>
                        </>
                      )}
                    </button>
                  </div>
                )
              ) : (
                <div className="rounded-xl bg-[#F4F8FF] border border-dashed border-[#BFD6FF] p-3 text-center text-xs text-[#4A678C]">
                  El titular aún no ha añadido contacto de emergencia en su ficha.
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
