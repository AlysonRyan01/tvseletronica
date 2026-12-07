import { useState, type FormEvent } from 'react';
import { useToast } from '../components/Toast';
import { sendSiteContact } from '../services/api';
import { useCooldown } from './useCooldown';

interface Options {
  subject: string;
  validate?: (message: string) => string | null;
  buildMessage?: (message: string) => string;
  attachments?: () => File[];
  onSuccess?: () => void;
}

export function useContactForm({ subject, validate, buildMessage, attachments, onSuccess }: Options) {
  const toast = useToast();
  const cooldown = useCooldown();
  const [sending, setSending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const field = (name: string) =>
      form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name=${name}]`)?.value.trim() ?? '';
    const name = field('name');
    const phone = field('phone');
    const email = field('email');
    const message = field('message');

    if (!name || !phone) return toast.error('Nome e telefone são obrigatórios.');
    if (email && !email.includes('@')) return toast.error('E-mail inválido.');
    const problem = validate?.(message);
    if (problem) return toast.error(problem);

    setSending(true);
    const result = await sendSiteContact({
      subject,
      name,
      phone,
      email,
      message: buildMessage ? buildMessage(message) : message,
      files: attachments?.() ?? [],
    });
    setSending(false);

    if (result.success) {
      toast.success('Mensagem enviada com sucesso! Entraremos em contato em breve.');
      form.reset();
      onSuccess?.();
      cooldown.start();
    } else {
      toast.error(result.message || 'Erro ao enviar. Tente novamente.');
    }
  }

  return { onSubmit, sending, cooldownLabel: cooldown.label };
}
