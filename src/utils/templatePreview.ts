/**
 * Converts WhatsAppTemplate (API format) to props for TemplatePreviewBubble.
 * Substitutes {{1}}, {{2}}, etc. with sample values from example.body_text or defaults.
 */
import type { WhatsAppTemplate, WhatsAppTemplateComponent } from './types';
import type { TemplatePreviewBubbleProps } from '../components/TemplatePreviewBubble';

type TemplateType = TemplatePreviewBubbleProps['templateType'];

const SAMPLE_VALUES = ['User', 'Sample', 'Example', 'Value'];

function substituteVariables(text: string, examples?: string[][]): string {
  if (!text) return '';
  let out = text;
  const values = examples?.[0] ?? SAMPLE_VALUES;
  values.forEach((val, i) => {
    const placeholder = String(i + 1);
    const re = new RegExp(`\\{\\{${placeholder}\\}\\}`, 'g');
    out = out.replace(re, val || `{{${placeholder}}}`);
  });
  return out;
}

export function whatsAppTemplateToPreviewProps(
  template: WhatsAppTemplate
): Omit<TemplatePreviewBubbleProps, 'maxWidth'> {
  const components = template.components ?? [];
  const header = components.find((c) => c.type === 'HEADER') as
    | (WhatsAppTemplateComponent & { example?: { header_handle?: string[] } })
    | undefined;
  const bodyComp = components.find((c) => c.type === 'BODY') as
    | (WhatsAppTemplateComponent & { example?: { body_text?: string[][] } })
    | undefined;
  const footerComp = components.find((c) => c.type === 'FOOTER');
  const buttonsComp = components.find((c) => c.type === 'BUTTONS') as
    | (WhatsAppTemplateComponent & {
        buttons?: Array<{
          type: string;
          text?: string;
          url?: string;
          phone_number?: string;
          example?: string[];
        }>;
      })
    | undefined;

  const headerFormat = header?.format as string | undefined;
  const headerText = header?.format === 'TEXT' ? (header.text ?? '') : '';
  const headerMediaUrl =
    (header?.example as { header_handle?: string[] } | undefined)?.header_handle?.[0] ?? '';
  const bodyRaw = bodyComp?.text ?? '';
  const bodyExamples = bodyComp?.example as { body_text?: string[][] } | undefined;
  const body = substituteVariables(bodyRaw, bodyExamples?.body_text);
  const footer = footerComp?.text ?? '';

  let templateType: TemplateType = 'TEXT';
  if (headerFormat === 'IMAGE') templateType = 'IMAGE';
  else if (headerFormat === 'VIDEO') templateType = 'VIDEO';
  else if (headerFormat === 'DOCUMENT') templateType = 'DOCUMENT';
  else if (headerFormat === 'TEXT' || !headerFormat) {
    templateType = buttonsComp?.buttons?.length ? 'BUTTON' : 'TEXT';
  }

  const actions: TemplatePreviewBubbleProps['actions'] = [];
  const quickReplies: TemplatePreviewBubbleProps['quickReplies'] = [];
  const buttons = buttonsComp?.buttons ?? [];

  buttons.forEach((btn, idx) => {
    const id = `btn-${idx}`;
    if (btn.type === 'QUICK_REPLY') {
      quickReplies.push({ id, label: btn.text ?? 'Reply' });
    } else if (btn.type === 'URL') {
      const url = (btn.example as string[] | undefined)?.[0] ?? btn.url ?? '#';
      actions.push({ id, label: btn.text ?? 'Open', url });
    } else if (btn.type === 'PHONE_NUMBER') {
      actions.push({
        id,
        label: btn.text ?? 'Call',
        url: btn.phone_number ? `tel:${btn.phone_number}` : undefined,
      });
    } else if (btn.type === 'COPY_CODE') {
      actions.push({ id, label: btn.text ?? 'Copy' });
    }
  });

  return {
    templateType,
    headerText: headerText || undefined,
    headerMediaUrl: headerMediaUrl || undefined,
    body,
    footer,
    actions,
    quickReplies,
  };
}
