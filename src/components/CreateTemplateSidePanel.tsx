import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { apiService } from '../services/api';
import { useApiCall } from '../hooks/useApiCall';
import type {
  SubmitTemplateComponent,
  SubmitTemplateButton,
  SubmitTemplateCarouselCard,
  SubmitTemplateCarouselCardComponent,
} from '../utils/types';
import CloseIcon from './icons/CloseIcon';
import TrashIcon from './icons/TrashIcon';
import { TemplatePreviewBubble } from './TemplatePreviewBubble';
import { FileUploader, type MediaType, type PendingFile } from './FileUploader';
import { useProject } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { buildUploadFormData } from '../utils/uploadFormData';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onTemplateCreated?: () => void;
};

type TemplateType =
  | 'TEXT'
  | 'IMAGE'
  | 'BUTTON'
  | 'VIDEO'
  | 'DOCUMENT'
  | 'LOCATION'
  | 'CAROUSEL'
  | 'LIMITED TIME OFFERS';
type TemplateCategory = string;

/** Header / body / footer for TEXT, IMAGE, VIDEO, DOCUMENT, LOCATION */
type MediaHeaderType = 'image' | 'video';

interface CarouselCard {
  id: string;
  body: string;
  buttons: CallToActionItem[];
  quickReplies: QuickReplyItem[];
}

interface SampleValue {
  placeholder: string;
  value: string;
}

type InteractiveActionType = 'none' | 'call_to_action' | 'quick_replies' | 'all';
type CallToActionType = 'phone_number' | 'url' | 'copy_code';

interface CallToActionItem {
  id: string;
  actionType: CallToActionType;
  buttonTitle: string;
  phoneNumber: string;
  url: string;
  copyCode: string;
}

interface QuickReplyItem {
  id: string;
  buttonTitle: string;
}

const QUICK_REPLY_LIMIT = 3;
const ALL_URL_LIMIT = 2;
const ALL_PHONE_LIMIT = 1;
const ALL_COPY_CODE_LIMIT = 1;

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const CreateTemplateSidePanel: React.FC<Props> = ({ isOpen, onClose, onTemplateCreated }) => {
  const { selectedProject } = useProject();
  const { showToast } = useToast();
  const [templateCategory, setTemplateCategory] = useState<TemplateCategory | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templateType, setTemplateType] = useState<TemplateType>('TEXT');
  const [templateFormat, setTemplateFormat] = useState('');
  const [templateFooter, setTemplateFooter] = useState('');
  const [templateHeaderText, setTemplateHeaderText] = useState('');
  const [templateHeaderMediaUrl, setTemplateHeaderMediaUrl] = useState('');
  const [templateHeaderPendingFile, setTemplateHeaderPendingFile] = useState<PendingFile | null>(null);
  const [templateLocationHeader, setTemplateLocationHeader] = useState('');
  const [carouselFormat, setCarouselFormat] = useState('');
  const [carouselMediaType, setCarouselMediaType] = useState<'image' | 'video'>('image');
  const [carouselCards, setCarouselCards] = useState<CarouselCard[]>([
    {
      id: '1',
      body: '',
      buttons: [
        {
          id: 'c1-b1',
          actionType: 'phone_number',
          buttonTitle: '',
          phoneNumber: '',
          url: '',
          copyCode: '',
        },
      ],
      quickReplies: [],
    },
  ]);
  const [carouselCtaDropdownOpenMap, setCarouselCtaDropdownOpenMap] = useState<
    Record<string, boolean>
  >({});
  const [limitedTimeHeaderType, setLimitedTimeHeaderType] = useState<MediaHeaderType>('image');
  const [limitedTimeBody, setLimitedTimeBody] = useState('');
  const [limitedTimeOfferText, setLimitedTimeOfferText] = useState('');
  const [sampleValues, setSampleValues] = useState<SampleValue[]>([]);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
  const [interactiveActionType, setInteractiveActionType] = useState<InteractiveActionType>('none');
  const [callToActions, setCallToActions] = useState<CallToActionItem[]>([
    {
      id: '1',
      actionType: 'phone_number',
      buttonTitle: '',
      phoneNumber: '',
      url: '',
      copyCode: '',
    },
  ]);
  const [ctaDropdownOpenMap, setCtaDropdownOpenMap] = useState<Record<string, boolean>>({});
  const [quickReplies, setQuickReplies] = useState<QuickReplyItem[]>([
    { id: '1', buttonTitle: '' },
  ]);
  const [allQuickReplies, setAllQuickReplies] = useState<QuickReplyItem[]>([]);
  const [allUrls, setAllUrls] = useState<{ id: string; buttonTitle: string; url: string }[]>([]);
  const [allPhoneNumbers, setAllPhoneNumbers] = useState<
    { id: string; buttonTitle: string; phoneNumber: string }[]
  >([]);
  const [allCopyCodes, setAllCopyCodes] = useState<
    { id: string; buttonTitle: string; copyCode: string }[]
  >([]);

  const slideAnim = useRef(new Animated.Value(0)).current;

  const templateCategories: TemplateCategory[] = ['MARKETING', 'AUTHENTICATION', 'UTILITY'];

  const templateTypes: TemplateType[] = [
    'TEXT',
    'IMAGE',
    'BUTTON',
    'VIDEO',
    'DOCUMENT',
    'LOCATION',
    'CAROUSEL',
    'LIMITED TIME OFFERS',
  ];

  const callToActionTypes: { value: CallToActionType; label: string }[] = [
    { value: 'phone_number', label: 'Phone Number' },
    { value: 'url', label: 'URL' },
    { value: 'copy_code', label: 'Copy Code' },
  ];

  // Extract placeholders from template format (e.g., [[1]], [[2]], [[name]])
  useEffect(() => {
    const placeholderRegex = /\[\[(\d+|[a-zA-Z_][a-zA-Z0-9_]*)\]\]/g;
    const matches = Array.from(templateFormat.matchAll(placeholderRegex));
    const uniquePlaceholders = Array.from(new Set(matches.map((match) => match[1]))).sort(
      (a, b) => {
        // Sort numeric placeholders first, then alphabetical
        const aNum = parseInt(a, 10);
        const bNum = parseInt(b, 10);
        if (!isNaN(aNum) && !isNaN(bNum)) {
          return aNum - bNum;
        }
        if (!isNaN(aNum)) return -1;
        if (!isNaN(bNum)) return 1;
        return a.localeCompare(b);
      }
    );

    const newSampleValues: SampleValue[] = uniquePlaceholders.map((placeholder) => {
      const existing = sampleValues.find((sv) => sv.placeholder === placeholder);
      return {
        placeholder,
        value: existing?.value || '',
      };
    });

    setSampleValues(newSampleValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateFormat]);

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: isOpen ? 1 : 0,
      duration: isOpen ? 250 : 200,
      easing: isOpen ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isOpen, slideAnim]);

  const panelTranslateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [520, 0],
  });

  const overlayOpacity = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const handleClose = () => {
    // Reset form
    setTemplateCategory(null);
    setTemplateName('');
    setTemplateType('TEXT');
    setTemplateFormat('');
    setTemplateFooter('');
    setTemplateHeaderText('');
    setTemplateHeaderMediaUrl('');
    setTemplateLocationHeader('');
    setCarouselFormat('');
    setCarouselMediaType('image');
    setCarouselCards([
      {
        id: '1',
        body: '',
        buttons: [
          {
            id: 'c1-b1',
            actionType: 'phone_number',
            buttonTitle: '',
            phoneNumber: '',
            url: '',
            copyCode: '',
          },
        ],
        quickReplies: [],
      },
    ]);
    setCarouselCtaDropdownOpenMap({});
    setLimitedTimeHeaderType('image');
    setLimitedTimeBody('');
    setLimitedTimeOfferText('');
    setSampleValues([]);
    setInteractiveActionType('none');
    setCallToActions([
      {
        id: '1',
        actionType: 'phone_number',
        buttonTitle: '',
        phoneNumber: '',
        url: '',
        copyCode: '',
      },
    ]);
    setCtaDropdownOpenMap({});
    setQuickReplies([{ id: '1', buttonTitle: '' }]);
    setAllQuickReplies([]);
    setAllUrls([]);
    setAllPhoneNumbers([]);
    setAllCopyCodes([]);
    onClose();
  };

  const addCallToAction = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCallToActions((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        actionType: 'phone_number',
        buttonTitle: '',
        phoneNumber: '',
        url: '',
        copyCode: '',
      },
    ]);
  };

  const updateCallToAction = (
    id: string,
    field: keyof CallToActionItem,
    value: string | CallToActionType
  ) => {
    setCallToActions((prev) =>
      prev.map((cta) => (cta.id === id ? { ...cta, [field]: value } : cta))
    );
  };

  const removeCallToAction = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCallToActions((prev) => prev.filter((cta) => cta.id !== id));
    setCtaDropdownOpenMap((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const toggleCtaDropdown = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCtaDropdownOpenMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const addQuickReply = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setQuickReplies((prev) => [...prev, { id: String(Date.now()), buttonTitle: '' }]);
  };

  const updateQuickReply = (id: string, buttonTitle: string) => {
    setQuickReplies((prev) => prev.map((qr) => (qr.id === id ? { ...qr, buttonTitle } : qr)));
  };

  const removeQuickReply = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setQuickReplies((prev) => prev.filter((qr) => qr.id !== id));
  };

  const addAllQuickReply = () => {
    if (allQuickReplies.length >= QUICK_REPLY_LIMIT) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAllQuickReplies((prev) => [...prev, { id: String(Date.now()), buttonTitle: '' }]);
  };

  const updateAllQuickReply = (id: string, buttonTitle: string) => {
    setAllQuickReplies((prev) => prev.map((qr) => (qr.id === id ? { ...qr, buttonTitle } : qr)));
  };

  const removeAllQuickReply = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAllQuickReplies((prev) => prev.filter((qr) => qr.id !== id));
  };

  const addAllUrl = () => {
    if (allUrls.length >= ALL_URL_LIMIT) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAllUrls((prev) => [...prev, { id: String(Date.now()), buttonTitle: '', url: '' }]);
  };

  const updateAllUrl = (id: string, field: 'buttonTitle' | 'url', value: string) => {
    setAllUrls((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  };

  const removeAllUrl = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAllUrls((prev) => prev.filter((item) => item.id !== id));
  };

  const addAllPhoneNumber = () => {
    if (allPhoneNumbers.length >= ALL_PHONE_LIMIT) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAllPhoneNumbers((prev) => [
      ...prev,
      { id: String(Date.now()), buttonTitle: '', phoneNumber: '' },
    ]);
  };

  const updateAllPhoneNumber = (
    id: string,
    field: 'buttonTitle' | 'phoneNumber',
    value: string
  ) => {
    setAllPhoneNumbers((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removeAllPhoneNumber = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAllPhoneNumbers((prev) => prev.filter((item) => item.id !== id));
  };

  const addAllCopyCode = () => {
    if (allCopyCodes.length >= ALL_COPY_CODE_LIMIT) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAllCopyCodes((prev) => [...prev, { id: String(Date.now()), buttonTitle: '', copyCode: '' }]);
  };

  const updateAllCopyCode = (id: string, field: 'buttonTitle' | 'copyCode', value: string) => {
    setAllCopyCodes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const removeAllCopyCode = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAllCopyCodes((prev) => prev.filter((item) => item.id !== id));
  };

  const interactiveActionsCharCount = 0; // Placeholder for character count

  const addCarouselCard = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const cardId = String(Date.now());
    setCarouselCards((prev) => [
      ...prev,
      {
        id: cardId,
        body: '',
        buttons: [
          {
            id: `${cardId}-b1`,
            actionType: 'phone_number',
            buttonTitle: '',
            phoneNumber: '',
            url: '',
            copyCode: '',
          },
        ],
        quickReplies: [],
      },
    ]);
  };

  const updateCarouselCardBody = (cardId: string, body: string) => {
    setCarouselCards((prev) => prev.map((card) => (card.id === cardId ? { ...card, body } : card)));
  };

  const addCarouselCardButton = (cardId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const buttonId = `${cardId}-${Date.now()}`;
    setCarouselCards((prev) =>
      prev.map((card) =>
        card.id === cardId
          ? {
              ...card,
              buttons: [
                ...card.buttons,
                {
                  id: buttonId,
                  actionType: 'phone_number' as const,
                  buttonTitle: '',
                  phoneNumber: '',
                  url: '',
                  copyCode: '',
                },
              ],
            }
          : card
      )
    );
  };

  const updateCarouselCardButton = (
    cardId: string,
    buttonId: string,
    field: keyof CallToActionItem,
    value: string | CallToActionType
  ) => {
    setCarouselCards((prev) =>
      prev.map((card) =>
        card.id === cardId
          ? {
              ...card,
              buttons: card.buttons.map((btn) =>
                btn.id === buttonId ? { ...btn, [field]: value } : btn
              ),
            }
          : card
      )
    );
  };

  const removeCarouselCardButton = (cardId: string, buttonId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCarouselCards((prev) =>
      prev.map((card) =>
        card.id === cardId
          ? { ...card, buttons: card.buttons.filter((b) => b.id !== buttonId) }
          : card
      )
    );
    setCarouselCtaDropdownOpenMap((prev) => {
      const next = { ...prev };
      delete next[`${cardId}-${buttonId}`];
      return next;
    });
  };

  const getCarouselCtaDropdownOpen = (cardId: string, buttonId: string) =>
    !!carouselCtaDropdownOpenMap[`${cardId}-${buttonId}`];

  const toggleCarouselCtaDropdown = (cardId: string, buttonId: string) => {
    const key = `${cardId}-${buttonId}`;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCarouselCtaDropdownOpenMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const removeCarouselCard = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCarouselCards((prev) => prev.filter((card) => card.id !== id));
    setCarouselCtaDropdownOpenMap((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith(`${id}-`)) delete next[k];
      });
      return next;
    });
  };

  const addCarouselCardQuickReply = (cardId: string) => {
    const card = carouselCards.find((c) => c.id === cardId);
    if (card && card.quickReplies.length >= QUICK_REPLY_LIMIT) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const qrId = `${cardId}-qr-${Date.now()}`;
    setCarouselCards((prev) =>
      prev.map((card) =>
        card.id === cardId
          ? {
              ...card,
              quickReplies: [...card.quickReplies, { id: qrId, buttonTitle: '' }],
            }
          : card
      )
    );
  };

  const updateCarouselCardQuickReply = (cardId: string, qrId: string, buttonTitle: string) => {
    setCarouselCards((prev) =>
      prev.map((card) =>
        card.id === cardId
          ? {
              ...card,
              quickReplies: card.quickReplies.map((qr) =>
                qr.id === qrId ? { ...qr, buttonTitle } : qr
              ),
            }
          : card
      )
    );
  };

  const removeCarouselCardQuickReply = (cardId: string, qrId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setCarouselCards((prev) =>
      prev.map((card) =>
        card.id === cardId
          ? {
              ...card,
              quickReplies: card.quickReplies.filter((qr) => qr.id !== qrId),
            }
          : card
      )
    );
  };

  const showStandardFields =
    templateType === 'TEXT' ||
    templateType === 'IMAGE' ||
    templateType === 'VIDEO' ||
    templateType === 'DOCUMENT' ||
    templateType === 'LOCATION' ||
    templateType === 'BUTTON';
  const showCarouselFields = templateType === 'CAROUSEL';
  const showLimitedTimeFields = templateType === 'LIMITED TIME OFFERS';

  const submitTemplateAPI = useApiCall(
    (payload: Parameters<typeof apiService.submitTemplate>[0]) =>
      apiService.submitTemplate(payload),
    {
      showErrorToast: true,
      errorMessage: 'Failed to submit template',
      onSuccess: () => {
        handleClose();
        onTemplateCreated?.();
      },
    }
  );

  const isLoading = submitTemplateAPI.isLoading;

  const updateSampleValue = (placeholder: string, value: string) => {
    setSampleValues((prev) =>
      prev.map((sv) => (sv.placeholder === placeholder ? { ...sv, value } : sv))
    );
  };

  /** Build BUTTONS component from current interactive action state (CTA / quick reply / all). */
  const buildButtonsComponent = (): SubmitTemplateComponent | null => {
    const buttons: SubmitTemplateButton[] = [];
    if (interactiveActionType === 'call_to_action') {
      callToActions.forEach((cta) => {
        if (!cta.buttonTitle.trim()) return;
        if (cta.actionType === 'phone_number' && cta.phoneNumber.trim()) {
          buttons.push({
            type: 'PHONE_NUMBER',
            text: cta.buttonTitle.trim(),
            phone_number: cta.phoneNumber.trim(),
          });
        } else if (cta.actionType === 'url' && cta.url.trim()) {
          const hasParam = /\{\{\d+\}\}/.test(cta.url);
          buttons.push({
            type: 'URL',
            text: cta.buttonTitle.trim(),
            url: cta.url.trim(),
            ...(hasParam ? { example: [cta.url.trim()] } : {}),
          });
        } else if (cta.actionType === 'copy_code' && cta.copyCode.trim()) {
          buttons.push({ type: 'COPY_CODE', example: cta.copyCode.trim() });
        }
      });
    } else if (interactiveActionType === 'quick_replies') {
      quickReplies.forEach((qr) => {
        if (qr.buttonTitle.trim()) {
          buttons.push({ type: 'QUICK_REPLY', text: qr.buttonTitle.trim() });
        }
      });
    } else if (interactiveActionType === 'all') {
      allPhoneNumbers.forEach((p) => {
        if ((p.buttonTitle.trim() || p.phoneNumber.trim()) && p.phoneNumber.trim()) {
          buttons.push({
            type: 'PHONE_NUMBER',
            text: (p.buttonTitle || 'Call').trim(),
            phone_number: p.phoneNumber.trim(),
          });
        }
      });
      allUrls.forEach((u) => {
        if ((u.buttonTitle.trim() || u.url.trim()) && u.url.trim()) {
          const hasParam = /\{\{\d+\}\}/.test(u.url);
          buttons.push({
            type: 'URL',
            text: (u.buttonTitle || 'URL').trim(),
            url: u.url.trim(),
            ...(hasParam ? { example: [u.url.trim()] } : {}),
          });
        }
      });
      allCopyCodes.forEach((c) => {
        if (c.copyCode.trim()) {
          buttons.push({
            type: 'COPY_CODE',
            example: c.copyCode.trim(),
          });
        }
      });
      allQuickReplies.forEach((qr) => {
        if (qr.buttonTitle.trim()) {
          buttons.push({ type: 'QUICK_REPLY', text: qr.buttonTitle.trim() });
        }
      });
    }
    if (buttons.length === 0) return null;
    return { type: 'BUTTONS', buttons };
  };

  /** Build components array for submit-template API from current form state (aligns with Templates_JSON.json). */
  const buildSubmitComponents = (headerMediaUrlOverride?: string): SubmitTemplateComponent[] => {
    const components: SubmitTemplateComponent[] = [];
    const headerMediaUrl = headerMediaUrlOverride ?? templateHeaderMediaUrl;

    if (showStandardFields) {
      // HEADER (TEXT / IMAGE / VIDEO / DOCUMENT / LOCATION as text)
      if (templateType === 'TEXT' || templateType === 'BUTTON') {
        if (templateHeaderText.trim()) {
          components.push({
            type: 'HEADER',
            format: 'TEXT',
            text: templateHeaderText.trim(),
          });
        }
      } else if (
        (templateType === 'IMAGE' || templateType === 'VIDEO' || templateType === 'DOCUMENT') &&
        headerMediaUrl.trim()
      ) {
        const format = templateType === 'IMAGE' ? 'IMAGE' : templateType === 'VIDEO' ? 'VIDEO' : 'DOCUMENT';
        components.push({
          type: 'HEADER',
          format,
          example: { header_handle: [headerMediaUrl.trim()] },
        });
      } else if (templateType === 'LOCATION' && templateLocationHeader.trim()) {
        components.push({
          type: 'HEADER',
          format: 'TEXT',
          text: templateLocationHeader.trim(),
        });
      }

      // BODY
      const bodyText = templateFormat.trim();
      const bodyExample =
        sampleValues.length > 0
          ? { body_text: sampleValues.map((sv) => sv.value || '') }
          : undefined;
      components.push({
        type: 'BODY',
        text: bodyText,
        ...(bodyExample ? { example: bodyExample } : {}),
      });

      // FOOTER
      if (templateFooter.trim()) {
        components.push({ type: 'FOOTER', text: templateFooter.trim() });
      }

      // BUTTONS
      const buttonsComp = buildButtonsComponent();
      if (buttonsComp) components.push(buttonsComp);
    } else if (showCarouselFields) {
      // Carousel: BODY (carousel intro) + CAROUSEL (cards)
      const carouselBodyText = carouselFormat.trim() || ' ';
      const carouselBodyExample =
        sampleValues.length > 0
          ? { body_text: sampleValues.map((sv) => sv.value || '') }
          : undefined;
      components.push({
        type: 'BODY',
        text: carouselBodyText,
        ...(carouselBodyExample ? { example: carouselBodyExample } : {}),
      });

      const cards: SubmitTemplateCarouselCard[] = carouselCards
        .filter((card) => card.body.trim() || card.buttons.some((b) => b.buttonTitle.trim()) || card.quickReplies.some((q) => q.buttonTitle.trim()))
        .map((card) => {
          const cardComponents: SubmitTemplateCarouselCardComponent[] = [];
          // Card HEADER (IMAGE/VIDEO – same type for all cards; no per-card URL in form, send empty or placeholder)
          const mediaFormat = carouselMediaType === 'image' ? 'IMAGE' : 'VIDEO';
          cardComponents.push({
            type: 'HEADER',
            format: mediaFormat,
            example: { header_handle: [''] },
          });
          // Card BODY
          cardComponents.push({
            type: 'BODY',
            text: card.body.trim() || ' ',
          });
          // Card BUTTONS
          const cardButtons: SubmitTemplateButton[] = [];
          card.buttons.forEach((b) => {
            if (!b.buttonTitle.trim()) return;
            if (b.actionType === 'phone_number' && b.phoneNumber.trim()) {
              cardButtons.push({
                type: 'PHONE_NUMBER',
                text: b.buttonTitle.trim(),
                phone_number: b.phoneNumber.trim(),
              });
            } else if (b.actionType === 'url' && b.url.trim()) {
              const hasParam = /\{\{\d+\}\}/.test(b.url);
              cardButtons.push({
                type: 'URL',
                text: b.buttonTitle.trim(),
                url: b.url.trim(),
                ...(hasParam ? { example: [b.url.trim()] } : {}),
              });
            } else if (b.actionType === 'copy_code' && b.copyCode.trim()) {
              cardButtons.push({ type: 'COPY_CODE', example: b.copyCode.trim() });
            }
          });
          card.quickReplies.forEach((q) => {
            if (q.buttonTitle.trim()) {
              cardButtons.push({ type: 'QUICK_REPLY', text: q.buttonTitle.trim() });
            }
          });
          if (cardButtons.length > 0) {
            cardComponents.push({ type: 'BUTTONS', buttons: cardButtons });
          }
          return { components: cardComponents };
        });

      if (cards.length > 0) {
        components.push({ type: 'CAROUSEL', cards });
      }
    } else if (showLimitedTimeFields) {
      // LIMITED_TIME_OFFER
      if (limitedTimeOfferText.trim()) {
        components.push({
          type: 'LIMITED_TIME_OFFER',
          limited_time_offer: {
            text: limitedTimeOfferText.trim(),
            has_expiration: false,
          },
        });
      }
      // BODY
      const ltoBodyText = limitedTimeBody.trim();
      const ltoBodyExample =
        sampleValues.length > 0
          ? { body_text: sampleValues.map((sv) => sv.value || '') }
          : undefined;
      components.push({
        type: 'BODY',
        text: ltoBodyText,
        ...(ltoBodyExample ? { example: ltoBodyExample } : {}),
      });
      // FOOTER (reuse templateFooter if present in LTO section – form may have one)
      if (templateFooter.trim()) {
        components.push({ type: 'FOOTER', text: templateFooter.trim() });
      }
      const buttonsComp = buildButtonsComponent();
      if (buttonsComp) components.push(buttonsComp);
    }

    return components;
  };

  const handleSubmit = async () => {
    // Validation
    if (!templateCategory) {
      // Show error toast
      return;
    }
    if (!templateName || !/^[a-z0-9_]+$/.test(templateName)) {
      // Show error toast
      return;
    }

    const category =
      typeof templateCategory === 'string'
        ? templateCategory.toUpperCase().replace(/\s+/g, '_')
        : templateCategory;

    let hasBody = false;
    if (showStandardFields) {
      hasBody = !!templateFormat.trim();
    } else if (showCarouselFields) {
      hasBody = !!carouselFormat.trim() && carouselCards.some((c) => c.body.trim());
    } else if (showLimitedTimeFields) {
      hasBody = !!limitedTimeBody.trim();
    }
    if (!hasBody) {
      // Show error toast
      return;
    }

    // Upload pending file first if we have one (deferred upload)
    let headerMediaUrlOverride: string | undefined;
    if (templateHeaderPendingFile) {
      const formData = await buildUploadFormData(
        templateHeaderPendingFile,
        selectedProject?.businessId
      );
      if (!formData) {
        showToast({ title: 'Please sign in to upload files', type: 'error' });
        return;
      }
      const uploadRes = await apiService.uploadFile(formData);
      if (!uploadRes.success || !uploadRes.data?.publicUrl) {
        const msg =
          typeof uploadRes.error === 'object' && uploadRes.error?.displayError
            ? uploadRes.error.displayError
            : 'Upload failed';
        showToast({ title: msg, type: 'error' });
        return;
      }
      headerMediaUrlOverride = uploadRes.data.publicUrl;
      // Revoke blob URL if we had one
      if (templateHeaderMediaUrl.startsWith('blob:') && typeof URL !== 'undefined' && URL.revokeObjectURL) {
        URL.revokeObjectURL(templateHeaderMediaUrl);
      }
      setTemplateHeaderMediaUrl(headerMediaUrlOverride);
      setTemplateHeaderPendingFile(null);
    }

    const components = buildSubmitComponents(headerMediaUrlOverride);
    if (components.length === 0) {
      return;
    }

    submitTemplateAPI.execute({
      name: templateName.trim(),
      category,
      language: 'en',
      components,
    });
  };

  const formatCharCount = templateFormat.length;
  const footerCharCount = templateFooter.length;

  // Build preview body: substitute [[1]], [[2]], {{1}}, {{2}} with sample values
  const getPreviewBody = (): string => {
    const body = showStandardFields
      ? templateFormat
      : showLimitedTimeFields
        ? limitedTimeBody
        : showCarouselFields && carouselCards[0]
          ? carouselCards[0].body
          : '';
    let out = body;
    sampleValues.forEach((sv) => {
      const re1 = new RegExp(`\\[\\[${escapeRegex(sv.placeholder)}\\]\\]`, 'g');
      const re2 = new RegExp(`\\{\\{${escapeRegex(sv.placeholder)}\\}\\}`, 'g');
      out = out.replace(re1, sv.value || `{{${sv.placeholder}}}`);
      out = out.replace(re2, sv.value || `{{${sv.placeholder}}}`);
    });
    return out;
  };

  const previewBody = getPreviewBody();
  const previewFooter = showStandardFields ? templateFooter : '';

  const previewActions = (() => {
    if (!showStandardFields && !showLimitedTimeFields) return [];
    if (interactiveActionType === 'call_to_action') {
      return callToActions
        .filter((cta) => cta.buttonTitle.trim() !== '')
        .map((cta) => ({
          id: cta.id,
          label: cta.buttonTitle,
          url:
            cta.actionType === 'url'
              ? cta.url
              : cta.actionType === 'phone_number'
                ? `tel:${cta.phoneNumber}`
                : undefined,
        }));
    }
    if (interactiveActionType === 'all') {
      const actions: { id: string; label: string; url?: string }[] = [];
      allUrls.forEach((u) => {
        if (u.buttonTitle.trim() || u.url.trim()) {
          actions.push({ id: u.id, label: u.buttonTitle || 'URL', url: u.url || undefined });
        }
      });
      allPhoneNumbers.forEach((p) => {
        if (p.buttonTitle.trim() || p.phoneNumber.trim()) {
          actions.push({
            id: p.id,
            label: p.buttonTitle || 'Call',
            url: p.phoneNumber ? `tel:${p.phoneNumber}` : undefined,
          });
        }
      });
      allCopyCodes.forEach((c) => {
        if (c.buttonTitle.trim() || c.copyCode.trim()) {
          actions.push({ id: c.id, label: c.buttonTitle || 'Copy', url: undefined });
        }
      });
      return actions;
    }
    return [];
  })();

  const previewQuickReplies =
    (showStandardFields || showLimitedTimeFields) &&
    (interactiveActionType === 'quick_replies' || interactiveActionType === 'all')
      ? (interactiveActionType === 'all' ? allQuickReplies : quickReplies).map((qr) => ({
          id: qr.id,
          label: qr.buttonTitle || 'Reply',
        }))
      : [];

  return (
    <Animated.View
      pointerEvents={isOpen ? 'auto' : 'none'}
      style={[styles.sidePanelOverlay, { opacity: overlayOpacity }]}
    >
      <Animated.View
        style={[
          styles.sidePanel,
          {
            transform: [{ translateX: panelTranslateX }],
          },
        ]}
      >
        {/* Header */}
        <View style={styles.sidePanelHeader}>
          <TouchableOpacity onPress={handleClose} style={styles.sidePanelCloseButton}>
            <CloseIcon width={24} height={24} color="#1C1C1C" />
          </TouchableOpacity>
          <Text style={styles.sidePanelTitle}>New Template</Text>
        </View>

        <View style={styles.sidePanelBody}>
          {/* Left: Form */}
          <ScrollView
            style={styles.sidePanelFormScroll}
            contentContainerStyle={styles.sidePanelScrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.sidePanelContent}>
              {/* Template Category */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  Template Category<Text style={styles.fieldRequired}>*</Text>
                </Text>
                <View
                  style={[
                    styles.dropdownWrapper,
                    isCategoryDropdownOpen && styles.dropdownWrapperOpen,
                  ]}
                >
                  <TouchableOpacity
                    style={[
                      styles.dropdownTrigger,
                      isCategoryDropdownOpen && styles.dropdownTriggerOpen,
                    ]}
                    activeOpacity={0.7}
                    onPress={() => {
                      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                      setIsCategoryDropdownOpen((prev) => !prev);
                    }}
                  >
                    <Text
                      style={templateCategory ? styles.dropdownValue : styles.dropdownPlaceholder}
                    >
                      {templateCategory || 'Select...'}
                    </Text>
                    <Text
                      style={[
                        styles.dropdownIcon,
                        isCategoryDropdownOpen && styles.dropdownIconOpen,
                      ]}
                    >
                      {isCategoryDropdownOpen ? '▲' : '▼'}
                    </Text>
                  </TouchableOpacity>
                  {isCategoryDropdownOpen && (
                    <ScrollView
                      style={styles.dropdownMenu}
                      nestedScrollEnabled
                      keyboardShouldPersistTaps="handled"
                      bounces={false}
                    >
                      {templateCategories.map((category) => (
                        <TouchableOpacity
                          key={category}
                          style={[
                            styles.dropdownItem,
                            templateCategory === category && styles.dropdownItemSelected,
                          ]}
                          activeOpacity={0.7}
                          onPress={() => {
                            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                            setTemplateCategory(category);
                            setIsCategoryDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownItemText,
                              templateCategory === category && styles.dropdownItemTextSelected,
                            ]}
                          >
                            {category}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  )}
                </View>
              </View>

              {/* Template Name */}
              <View style={styles.fieldGroup}>
                <View style={styles.fieldLabelRow}>
                  <Text style={styles.fieldLabel}>
                    Template Name<Text style={styles.fieldRequired}>*</Text>
                  </Text>
                </View>
                <TextInput
                  style={styles.fieldInput}
                  placeholder="-Select-"
                  placeholderTextColor="#98A2B3"
                  value={templateName}
                  onChangeText={setTemplateName}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Text style={styles.fieldHelperText}>
                  Name can only be in lowercase alphanumeric characters and underscores. Special
                  characters and white-space are not allowed
                </Text>
              </View>

              {/* Template Type */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  Template Type<Text style={styles.fieldRequired}>*</Text>
                </Text>
                <View
                  style={[styles.dropdownWrapper, isTypeDropdownOpen && styles.dropdownWrapperOpen]}
                >
                  <TouchableOpacity
                    style={[
                      styles.dropdownTrigger,
                      isTypeDropdownOpen && styles.dropdownTriggerOpen,
                    ]}
                    activeOpacity={0.7}
                    onPress={() => {
                      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                      setIsTypeDropdownOpen((prev) => !prev);
                    }}
                  >
                    <Text style={styles.dropdownValue}>{templateType}</Text>
                    <Text
                      style={[styles.dropdownIcon, isTypeDropdownOpen && styles.dropdownIconOpen]}
                    >
                      {isTypeDropdownOpen ? '▲' : '▼'}
                    </Text>
                  </TouchableOpacity>
                  {isTypeDropdownOpen && (
                    <ScrollView
                      style={styles.dropdownMenu}
                      nestedScrollEnabled
                      keyboardShouldPersistTaps="handled"
                      bounces={false}
                    >
                      {templateTypes.map((type) => (
                        <TouchableOpacity
                          key={type}
                          style={[
                            styles.dropdownItem,
                            templateType === type && styles.dropdownItemSelected,
                          ]}
                          activeOpacity={0.7}
                          onPress={() => {
                            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                            if (type !== templateType && templateHeaderMediaUrl.trim()) {
                              // Only call delete for real URLs; blob URLs were never uploaded
                              if (!templateHeaderMediaUrl.startsWith('blob:')) {
                                apiService.deleteMedia(templateHeaderMediaUrl).catch(() => {});
                              } else if (typeof URL !== 'undefined' && URL.revokeObjectURL) {
                                URL.revokeObjectURL(templateHeaderMediaUrl);
                              }
                            }
                            if (type !== templateType) {
                              setTemplateHeaderMediaUrl('');
                              setTemplateHeaderPendingFile(null);
                            }
                            setTemplateType(type);
                            setIsTypeDropdownOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.dropdownItemText,
                              templateType === type && styles.dropdownItemTextSelected,
                            ]}
                          >
                            {type}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  )}
                </View>
              </View>

              {/* Type-specific content: Header, Body, Footer (or Carousel / Limited Time) */}
              {showStandardFields && (
                <>
                  {/* Header - label depends on type */}
                  <View style={styles.fieldGroup}>
                    <View style={styles.fieldLabelRow}>
                      <Text style={styles.fieldLabel}>
                        {templateType === 'TEXT' || templateType === 'BUTTON'
                          ? 'Text Header'
                          : templateType === 'IMAGE'
                            ? 'Image Header'
                            : templateType === 'VIDEO'
                              ? 'Video Header'
                              : templateType === 'DOCUMENT'
                                ? 'Document Header'
                                : 'Location Header'}
                        <Text style={styles.fieldRequired}>*</Text>
                      </Text>
                    </View>
                    {(templateType === 'TEXT' || templateType === 'BUTTON') && (
                      <TextInput
                        style={styles.fieldInput}
                        placeholder="Enter header text"
                        placeholderTextColor="#98A2B3"
                        value={templateHeaderText}
                        onChangeText={setTemplateHeaderText}
                      />
                    )}
                    {(templateType === 'IMAGE' ||
                      templateType === 'VIDEO' ||
                      templateType === 'DOCUMENT') && (
                      <FileUploader
                        mediaType={
                          (templateType === 'IMAGE'
                            ? 'image'
                            : templateType === 'VIDEO'
                              ? 'video'
                              : 'document') as MediaType
                        }
                        value={templateHeaderMediaUrl}
                        onChange={setTemplateHeaderMediaUrl}
                        onRemove={async (url) => {
                          // Skip delete for local URLs (blob:, file:) - never uploaded
                          if (url.startsWith('blob:') || url.startsWith('file:')) return;
                          const res = await apiService.deleteMedia(url);
                          if (!res.success) {
                            const err = res.error;
                            const msg =
                              typeof err === 'string'
                                ? err
                                : err?.errorMessage ?? 'Failed to remove';
                            throw new Error(msg);
                          }
                        }}
                        businessId={selectedProject?.businessId}
                        deferUpload={true}
                        onPendingFileChange={setTemplateHeaderPendingFile}
                      />
                    )}
                    {templateType === 'LOCATION' && (
                      <TextInput
                        style={styles.fieldInput}
                        placeholder="Address or location name"
                        placeholderTextColor="#98A2B3"
                        value={templateLocationHeader}
                        onChangeText={setTemplateLocationHeader}
                      />
                    )}
                  </View>

                  {/* Body */}
                  <View style={styles.fieldGroup}>
                    <View style={styles.fieldLabelRow}>
                      <Text style={styles.fieldLabel}>
                        Body<Text style={styles.fieldRequired}>*</Text>
                      </Text>
                      <Text style={styles.fieldCharCount}>{formatCharCount}/1024</Text>
                    </View>
                    <TextInput
                      style={styles.textArea}
                      placeholder="Enter template message..."
                      placeholderTextColor="#98A2B3"
                      value={templateFormat}
                      onChangeText={setTemplateFormat}
                      multiline
                      maxLength={1024}
                      textAlignVertical="top"
                    />
                    <Text style={styles.fieldHelperText}>
                      Use text formatting - *bold* , _italic_ & ~strikethrough~
                      {'\n'}e.g. - Hello [[1]], your code will expire in [[2]] mins.
                    </Text>
                  </View>

                  {/* Sample Values */}
                  {sampleValues.length > 0 && (
                    <View style={styles.fieldGroup}>
                      <Text style={styles.fieldLabel}>
                        Sample Values<Text style={styles.fieldRequired}>*</Text>
                      </Text>
                      {sampleValues.map((sampleValue) => (
                        <View key={sampleValue.placeholder} style={styles.sampleValueRow}>
                          <View style={styles.sampleValuePlaceholder}>
                            <Text style={styles.sampleValuePlaceholderText}>
                              {`[[${sampleValue.placeholder}]]`}
                            </Text>
                          </View>
                          <TextInput
                            style={styles.sampleValueInput}
                            placeholder="Enter value"
                            placeholderTextColor="#98A2B3"
                            value={sampleValue.value}
                            onChangeText={(value) =>
                              updateSampleValue(sampleValue.placeholder, value)
                            }
                          />
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Footer */}
                  <View style={styles.fieldGroup}>
                    <View style={styles.fieldLabelRow}>
                      <Text style={styles.fieldLabel}>Footer</Text>
                      <Text style={styles.fieldCharCount}>{footerCharCount}/60</Text>
                    </View>
                    <TextInput
                      style={styles.footerTextArea}
                      placeholder="Enter here"
                      placeholderTextColor="#98A2B3"
                      value={templateFooter}
                      onChangeText={setTemplateFooter}
                      multiline
                      maxLength={60}
                      textAlignVertical="top"
                    />
                  </View>
                </>
              )}

              {showCarouselFields && (
                <>
                  <View style={styles.fieldGroup}>
                    <View style={styles.fieldLabelRow}>
                      <Text style={styles.fieldLabel}>
                        Format (Header)<Text style={styles.fieldRequired}>*</Text>
                      </Text>
                    </View>
                    <TextInput
                      style={styles.fieldInput}
                      placeholder="Carousel format / header text"
                      placeholderTextColor="#98A2B3"
                      value={carouselFormat}
                      onChangeText={setCarouselFormat}
                    />
                  </View>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Media type (same for all cards)</Text>
                    <View style={styles.interactiveActionOptions}>
                      <TouchableOpacity
                        style={[
                          styles.interactiveActionOption,
                          carouselMediaType === 'image' && styles.interactiveActionOptionSelected,
                        ]}
                        onPress={() => setCarouselMediaType('image')}
                      >
                        <View
                          style={[
                            styles.radioOuter,
                            carouselMediaType === 'image' && styles.radioOuterSelected,
                          ]}
                        >
                          {carouselMediaType === 'image' && <View style={styles.radioInner} />}
                        </View>
                        <Text
                          style={[
                            styles.interactiveActionOptionText,
                            carouselMediaType === 'image' &&
                              styles.interactiveActionOptionTextSelected,
                          ]}
                        >
                          Image
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.interactiveActionOption,
                          carouselMediaType === 'video' && styles.interactiveActionOptionSelected,
                        ]}
                        onPress={() => setCarouselMediaType('video')}
                      >
                        <View
                          style={[
                            styles.radioOuter,
                            carouselMediaType === 'video' && styles.radioOuterSelected,
                          ]}
                        >
                          {carouselMediaType === 'video' && <View style={styles.radioInner} />}
                        </View>
                        <Text
                          style={[
                            styles.interactiveActionOptionText,
                            carouselMediaType === 'video' &&
                              styles.interactiveActionOptionTextSelected,
                          ]}
                        >
                          Video
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  {carouselCards.map((card, index) => (
                    <View key={card.id} style={[styles.ctaPanel, styles.carouselCardPanel]}>
                      <View style={styles.ctaItemHeader}>
                        <Text style={styles.ctaItemLabel}>Card {index + 1}</Text>
                        <TouchableOpacity
                          style={styles.deleteIconButton}
                          onPress={() => removeCarouselCard(card.id)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <TrashIcon size={20} color="#98A2B3" />
                        </TouchableOpacity>
                      </View>
                      <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>Body</Text>
                        <TextInput
                          style={styles.textArea}
                          placeholder="Card body text"
                          placeholderTextColor="#98A2B3"
                          value={card.body}
                          onChangeText={(v) => updateCarouselCardBody(card.id, v)}
                          multiline
                          textAlignVertical="top"
                        />
                      </View>
                      {card.buttons.map((cta, ctaIndex) => (
                        <View key={cta.id} style={styles.ctaItem}>
                          <View style={styles.ctaItemHeader}>
                            <Text style={styles.ctaItemLabel}>Call to Action {ctaIndex + 1}</Text>
                            <View
                              style={[
                                styles.dropdownWrapper,
                                styles.ctaActionDropdown,
                                getCarouselCtaDropdownOpen(card.id, cta.id) &&
                                  styles.dropdownWrapperOpen,
                              ]}
                            >
                              <TouchableOpacity
                                style={[
                                  styles.dropdownTrigger,
                                  getCarouselCtaDropdownOpen(card.id, cta.id) &&
                                    styles.dropdownTriggerOpen,
                                ]}
                                activeOpacity={0.7}
                                onPress={() => toggleCarouselCtaDropdown(card.id, cta.id)}
                              >
                                <Text style={styles.dropdownValue}>
                                  {callToActionTypes.find((t) => t.value === cta.actionType)
                                    ?.label ?? 'Select...'}
                                </Text>
                                <Text
                                  style={[
                                    styles.dropdownIcon,
                                    getCarouselCtaDropdownOpen(card.id, cta.id) &&
                                      styles.dropdownIconOpen,
                                  ]}
                                >
                                  {getCarouselCtaDropdownOpen(card.id, cta.id) ? '▲' : '▼'}
                                </Text>
                              </TouchableOpacity>
                              {getCarouselCtaDropdownOpen(card.id, cta.id) && (
                                <ScrollView
                                  style={styles.dropdownMenu}
                                  nestedScrollEnabled
                                  keyboardShouldPersistTaps="handled"
                                  bounces={false}
                                >
                                  {callToActionTypes.map(({ value, label }) => (
                                    <TouchableOpacity
                                      key={value}
                                      style={[
                                        styles.dropdownItem,
                                        cta.actionType === value && styles.dropdownItemSelected,
                                      ]}
                                      activeOpacity={0.7}
                                      onPress={() => {
                                        LayoutAnimation.configureNext(
                                          LayoutAnimation.Presets.easeInEaseOut
                                        );
                                        updateCarouselCardButton(
                                          card.id,
                                          cta.id,
                                          'actionType',
                                          value
                                        );
                                        setCarouselCtaDropdownOpenMap((prev) => ({
                                          ...prev,
                                          [`${card.id}-${cta.id}`]: false,
                                        }));
                                      }}
                                    >
                                      <Text
                                        style={[
                                          styles.dropdownItemText,
                                          cta.actionType === value &&
                                            styles.dropdownItemTextSelected,
                                        ]}
                                      >
                                        {label}
                                      </Text>
                                    </TouchableOpacity>
                                  ))}
                                </ScrollView>
                              )}
                            </View>
                            <TouchableOpacity
                              style={styles.deleteIconButton}
                              onPress={() => removeCarouselCardButton(card.id, cta.id)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <TrashIcon size={20} color="#98A2B3" />
                            </TouchableOpacity>
                          </View>
                          <View style={styles.ctaItemFields}>
                            <TextInput
                              style={[styles.fieldInput, styles.ctaFieldFlex]}
                              placeholder="Button Title"
                              placeholderTextColor="#98A2B3"
                              value={cta.buttonTitle}
                              onChangeText={(v) =>
                                updateCarouselCardButton(card.id, cta.id, 'buttonTitle', v)
                              }
                            />
                            {cta.actionType === 'phone_number' && (
                              <View style={styles.phoneInputWrapper}>
                                <View style={styles.phonePrefix}>
                                  <Text style={styles.phonePrefixText}>+91</Text>
                                </View>
                                <TextInput
                                  style={styles.phoneInput}
                                  placeholder="Enter Number"
                                  placeholderTextColor="#98A2B3"
                                  value={cta.phoneNumber}
                                  onChangeText={(v) =>
                                    updateCarouselCardButton(card.id, cta.id, 'phoneNumber', v)
                                  }
                                  keyboardType="phone-pad"
                                />
                              </View>
                            )}
                            {cta.actionType === 'url' && (
                              <TextInput
                                style={[styles.fieldInput, styles.ctaFieldFlex]}
                                placeholder="Enter URL"
                                placeholderTextColor="#98A2B3"
                                value={cta.url}
                                onChangeText={(v) =>
                                  updateCarouselCardButton(card.id, cta.id, 'url', v)
                                }
                                keyboardType="url"
                              />
                            )}
                            {cta.actionType === 'copy_code' && (
                              <TextInput
                                style={[styles.fieldInput, styles.ctaFieldFlex]}
                                placeholder="Enter Copy Code"
                                placeholderTextColor="#98A2B3"
                                value={cta.copyCode}
                                onChangeText={(v) =>
                                  updateCarouselCardButton(card.id, cta.id, 'copyCode', v)
                                }
                              />
                            )}
                          </View>
                        </View>
                      ))}
                      <TouchableOpacity
                        style={styles.addCtaButton}
                        activeOpacity={0.7}
                        onPress={() => addCarouselCardButton(card.id)}
                      >
                        <Text style={styles.addCtaButtonIcon}>+</Text>
                        <Text style={styles.addCtaButtonText}>Add Call to Action</Text>
                      </TouchableOpacity>

                      {/* Quick Replies for this card */}
                      <View style={styles.fieldGroup}>
                        <Text style={styles.fieldLabel}>Quick Replies</Text>
                        {card.quickReplies.map((qr, qrIndex) => (
                          <View key={qr.id} style={styles.ctaItem}>
                            <View style={styles.ctaItemHeader}>
                              <Text style={styles.ctaItemLabel}>Quick Reply {qrIndex + 1}</Text>
                              <TextInput
                                style={[styles.fieldInput, styles.ctaFieldFlex]}
                                placeholder="Button Title"
                                placeholderTextColor="#98A2B3"
                                value={qr.buttonTitle}
                                onChangeText={(v) =>
                                  updateCarouselCardQuickReply(card.id, qr.id, v)
                                }
                              />
                              <TouchableOpacity
                                style={styles.deleteIconButton}
                                onPress={() => removeCarouselCardQuickReply(card.id, qr.id)}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                              >
                                <TrashIcon size={20} color="#98A2B3" />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))}
                        <TouchableOpacity
                          style={[
                            styles.addCtaButton,
                            card.quickReplies.length >= QUICK_REPLY_LIMIT &&
                              styles.addCtaButtonDisabled,
                          ]}
                          activeOpacity={0.7}
                          onPress={() => addCarouselCardQuickReply(card.id)}
                          disabled={card.quickReplies.length >= QUICK_REPLY_LIMIT}
                        >
                          <Text style={styles.addCtaButtonIcon}>+</Text>
                          <Text style={styles.addCtaButtonText}>
                            Add Quick Reply ({QUICK_REPLY_LIMIT - card.quickReplies.length})
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                  <TouchableOpacity
                    style={styles.addCtaButton}
                    activeOpacity={0.7}
                    onPress={addCarouselCard}
                  >
                    <Text style={styles.addCtaButtonIcon}>+</Text>
                    <Text style={styles.addCtaButtonText}>Add Card</Text>
                  </TouchableOpacity>
                </>
              )}

              {showLimitedTimeFields && (
                <>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Header type</Text>
                    <View style={styles.interactiveActionOptions}>
                      <TouchableOpacity
                        style={[
                          styles.interactiveActionOption,
                          limitedTimeHeaderType === 'image' &&
                            styles.interactiveActionOptionSelected,
                        ]}
                        onPress={() => setLimitedTimeHeaderType('image')}
                      >
                        <View
                          style={[
                            styles.radioOuter,
                            limitedTimeHeaderType === 'image' && styles.radioOuterSelected,
                          ]}
                        >
                          {limitedTimeHeaderType === 'image' && <View style={styles.radioInner} />}
                        </View>
                        <Text
                          style={[
                            styles.interactiveActionOptionText,
                            limitedTimeHeaderType === 'image' &&
                              styles.interactiveActionOptionTextSelected,
                          ]}
                        >
                          Image
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.interactiveActionOption,
                          limitedTimeHeaderType === 'video' &&
                            styles.interactiveActionOptionSelected,
                        ]}
                        onPress={() => setLimitedTimeHeaderType('video')}
                      >
                        <View
                          style={[
                            styles.radioOuter,
                            limitedTimeHeaderType === 'video' && styles.radioOuterSelected,
                          ]}
                        >
                          {limitedTimeHeaderType === 'video' && <View style={styles.radioInner} />}
                        </View>
                        <Text
                          style={[
                            styles.interactiveActionOptionText,
                            limitedTimeHeaderType === 'video' &&
                              styles.interactiveActionOptionTextSelected,
                          ]}
                        >
                          Video
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={styles.fieldGroup}>
                    <View style={styles.fieldLabelRow}>
                      <Text style={styles.fieldLabel}>
                        Body<Text style={styles.fieldRequired}>*</Text>
                      </Text>
                    </View>
                    <TextInput
                      style={styles.textArea}
                      placeholder="Enter body text"
                      placeholderTextColor="#98A2B3"
                      value={limitedTimeBody}
                      onChangeText={setLimitedTimeBody}
                      multiline
                      textAlignVertical="top"
                    />
                  </View>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>
                      Limited offer text<Text style={styles.fieldRequired}>*</Text>
                    </Text>
                    <TextInput
                      style={styles.footerTextArea}
                      placeholder="Limited time offer message"
                      placeholderTextColor="#98A2B3"
                      value={limitedTimeOfferText}
                      onChangeText={setLimitedTimeOfferText}
                      multiline
                      textAlignVertical="top"
                    />
                  </View>
                </>
              )}

              {/* Template Footer - kept for backward compatibility when no type selected; hidden when type-specific content is shown */}
              {!showStandardFields && !showCarouselFields && !showLimitedTimeFields && (
                <View style={styles.fieldGroup}>
                  <View style={styles.fieldLabelRow}>
                    <Text style={styles.fieldLabel}>Template Footer</Text>
                    <Text style={styles.fieldCharCount}>{footerCharCount}/60</Text>
                  </View>
                  <TextInput
                    style={styles.footerTextArea}
                    placeholder="Enter here"
                    placeholderTextColor="#98A2B3"
                    value={templateFooter}
                    onChangeText={setTemplateFooter}
                    multiline
                    maxLength={60}
                    textAlignVertical="top"
                  />
                </View>
              )}

              {/* Interactive Actions - for types that have buttons */}
              {(showStandardFields || showLimitedTimeFields) && (
                <View style={styles.fieldGroup}>
                  <View style={styles.fieldLabelRow}>
                    <Text style={styles.fieldLabel}>Interactive Actions</Text>
                    <Text style={styles.fieldCharCount}>{interactiveActionsCharCount}/60</Text>
                  </View>
                  <View style={styles.interactiveActionOptions}>
                    {(['none', 'call_to_action', 'quick_replies', 'all'] as const).map((option) => (
                      <TouchableOpacity
                        key={option}
                        style={[
                          styles.interactiveActionOption,
                          interactiveActionType === option &&
                            styles.interactiveActionOptionSelected,
                        ]}
                        activeOpacity={0.7}
                        onPress={() => {
                          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                          setInteractiveActionType(option);
                        }}
                      >
                        <View
                          style={[
                            styles.radioOuter,
                            interactiveActionType === option && styles.radioOuterSelected,
                          ]}
                        >
                          {interactiveActionType === option && <View style={styles.radioInner} />}
                        </View>
                        <Text
                          style={[
                            styles.interactiveActionOptionText,
                            interactiveActionType === option &&
                              styles.interactiveActionOptionTextSelected,
                          ]}
                        >
                          {option === 'none'
                            ? 'None'
                            : option === 'call_to_action'
                              ? 'Call to Action'
                              : option === 'quick_replies'
                                ? 'Quick Replies'
                                : 'All'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Call to Action Configuration Panel */}
                  {interactiveActionType === 'call_to_action' && (
                    <View style={styles.ctaPanel}>
                      {callToActions.map((cta, index) => (
                        <View key={cta.id} style={styles.ctaItem}>
                          <View style={styles.ctaItemHeader}>
                            <Text style={styles.ctaItemLabel}>Call to Action {index + 1}</Text>
                            <View
                              style={[
                                styles.dropdownWrapper,
                                styles.ctaActionDropdown,
                                ctaDropdownOpenMap[cta.id] && styles.dropdownWrapperOpen,
                              ]}
                            >
                              <TouchableOpacity
                                style={[
                                  styles.dropdownTrigger,
                                  ctaDropdownOpenMap[cta.id] && styles.dropdownTriggerOpen,
                                ]}
                                activeOpacity={0.7}
                                onPress={() => toggleCtaDropdown(cta.id)}
                              >
                                <Text style={styles.dropdownValue}>
                                  {callToActionTypes.find((t) => t.value === cta.actionType)
                                    ?.label ?? 'Select...'}
                                </Text>
                                <Text
                                  style={[
                                    styles.dropdownIcon,
                                    ctaDropdownOpenMap[cta.id] && styles.dropdownIconOpen,
                                  ]}
                                >
                                  {ctaDropdownOpenMap[cta.id] ? '▲' : '▼'}
                                </Text>
                              </TouchableOpacity>
                              {ctaDropdownOpenMap[cta.id] && (
                                <ScrollView
                                  style={styles.dropdownMenu}
                                  nestedScrollEnabled
                                  keyboardShouldPersistTaps="handled"
                                  bounces={false}
                                >
                                  {callToActionTypes.map(({ value, label }) => (
                                    <TouchableOpacity
                                      key={value}
                                      style={[
                                        styles.dropdownItem,
                                        cta.actionType === value && styles.dropdownItemSelected,
                                      ]}
                                      activeOpacity={0.7}
                                      onPress={() => {
                                        LayoutAnimation.configureNext(
                                          LayoutAnimation.Presets.easeInEaseOut
                                        );
                                        updateCallToAction(cta.id, 'actionType', value);
                                        setCtaDropdownOpenMap((prev) => ({
                                          ...prev,
                                          [cta.id]: false,
                                        }));
                                      }}
                                    >
                                      <Text
                                        style={[
                                          styles.dropdownItemText,
                                          cta.actionType === value &&
                                            styles.dropdownItemTextSelected,
                                        ]}
                                      >
                                        {label}
                                      </Text>
                                    </TouchableOpacity>
                                  ))}
                                </ScrollView>
                              )}
                            </View>
                            <TouchableOpacity
                              style={styles.deleteIconButton}
                              onPress={() => removeCallToAction(cta.id)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <TrashIcon size={20} color="#98A2B3" />
                            </TouchableOpacity>
                          </View>
                          <View style={styles.ctaItemFields}>
                            <TextInput
                              style={[styles.fieldInput, styles.ctaFieldFlex]}
                              placeholder="Button Title"
                              placeholderTextColor="#98A2B3"
                              value={cta.buttonTitle}
                              onChangeText={(v) => updateCallToAction(cta.id, 'buttonTitle', v)}
                            />
                            {cta.actionType === 'phone_number' && (
                              <View style={styles.phoneInputWrapper}>
                                <View style={styles.phonePrefix}>
                                  <Text style={styles.phonePrefixText}>+91</Text>
                                </View>
                                <TextInput
                                  style={styles.phoneInput}
                                  placeholder="Enter Number"
                                  placeholderTextColor="#98A2B3"
                                  value={cta.phoneNumber}
                                  onChangeText={(v) => updateCallToAction(cta.id, 'phoneNumber', v)}
                                  keyboardType="phone-pad"
                                />
                              </View>
                            )}
                            {cta.actionType === 'url' && (
                              <TextInput
                                style={[styles.fieldInput, styles.ctaFieldFlex]}
                                placeholder="Enter URL"
                                placeholderTextColor="#98A2B3"
                                value={cta.url}
                                onChangeText={(v) => updateCallToAction(cta.id, 'url', v)}
                                keyboardType="url"
                              />
                            )}
                            {cta.actionType === 'copy_code' && (
                              <TextInput
                                style={[styles.fieldInput, styles.ctaFieldFlex]}
                                placeholder="Enter Copy Code"
                                placeholderTextColor="#98A2B3"
                                value={cta.copyCode}
                                onChangeText={(v) => updateCallToAction(cta.id, 'copyCode', v)}
                              />
                            )}
                          </View>
                        </View>
                      ))}
                      <TouchableOpacity
                        style={styles.addCtaButton}
                        activeOpacity={0.7}
                        onPress={addCallToAction}
                      >
                        <Text style={styles.addCtaButtonIcon}>+</Text>
                        <Text style={styles.addCtaButtonText}>Add Call to Action</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* Quick Replies Panel */}
                  {interactiveActionType === 'quick_replies' && (
                    <View style={styles.ctaPanel}>
                      {quickReplies.map((qr, index) => (
                        <View key={qr.id} style={styles.ctaItem}>
                          <View style={styles.ctaItemHeader}>
                            <Text style={styles.ctaItemLabel}>Quick Reply {index + 1}</Text>
                            <TextInput
                              style={[styles.fieldInput, styles.ctaFieldFlex]}
                              placeholder="Button Title"
                              placeholderTextColor="#98A2B3"
                              value={qr.buttonTitle}
                              onChangeText={(v) => updateQuickReply(qr.id, v)}
                            />
                            <TouchableOpacity
                              style={styles.deleteIconButton}
                              onPress={() => removeQuickReply(qr.id)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <TrashIcon size={20} color="#98A2B3" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                      <TouchableOpacity
                        style={styles.addCtaButton}
                        activeOpacity={0.7}
                        onPress={addQuickReply}
                      >
                        <Text style={styles.addCtaButtonIcon}>+</Text>
                        <Text style={styles.addCtaButtonText}>Add Quick Reply</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* All Panel - add any of Quick Reply, URL, Phone Number, Copy Code */}
                  {interactiveActionType === 'all' && (
                    <View style={styles.ctaPanel}>
                      <View style={styles.allAddButtonsRow}>
                        <TouchableOpacity
                          style={[
                            styles.addCtaButton,
                            allQuickReplies.length >= QUICK_REPLY_LIMIT &&
                              styles.addCtaButtonDisabled,
                          ]}
                          activeOpacity={0.7}
                          onPress={addAllQuickReply}
                          disabled={allQuickReplies.length >= QUICK_REPLY_LIMIT}
                        >
                          <Text style={styles.addCtaButtonIcon}>+</Text>
                          <Text style={styles.addCtaButtonText}>
                            Add Quick Reply ({QUICK_REPLY_LIMIT - allQuickReplies.length})
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.addCtaButton,
                            allUrls.length >= ALL_URL_LIMIT && styles.addCtaButtonDisabled,
                          ]}
                          activeOpacity={0.7}
                          onPress={addAllUrl}
                          disabled={allUrls.length >= ALL_URL_LIMIT}
                        >
                          <Text style={styles.addCtaButtonIcon}>+</Text>
                          <Text style={styles.addCtaButtonText}>
                            Add URL ({ALL_URL_LIMIT - allUrls.length})
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.addCtaButton,
                            allPhoneNumbers.length >= ALL_PHONE_LIMIT &&
                              styles.addCtaButtonDisabled,
                          ]}
                          activeOpacity={0.7}
                          onPress={addAllPhoneNumber}
                          disabled={allPhoneNumbers.length >= ALL_PHONE_LIMIT}
                        >
                          <Text style={styles.addCtaButtonIcon}>+</Text>
                          <Text style={styles.addCtaButtonText}>
                            Add Phone Number ({ALL_PHONE_LIMIT - allPhoneNumbers.length})
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.addCtaButton,
                            allCopyCodes.length >= ALL_COPY_CODE_LIMIT &&
                              styles.addCtaButtonDisabled,
                          ]}
                          activeOpacity={0.7}
                          onPress={addAllCopyCode}
                          disabled={allCopyCodes.length >= ALL_COPY_CODE_LIMIT}
                        >
                          <Text style={styles.addCtaButtonIcon}>+</Text>
                          <Text style={styles.addCtaButtonText}>
                            Add Copy Code ({ALL_COPY_CODE_LIMIT - allCopyCodes.length})
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {allQuickReplies.map((qr, index) => (
                        <View key={qr.id} style={styles.ctaItem}>
                          <View style={styles.ctaItemHeader}>
                            <Text style={styles.ctaItemLabel}>Quick Reply {index + 1}</Text>
                            <TextInput
                              style={[styles.fieldInput, styles.ctaFieldFlex]}
                              placeholder="Button Title"
                              placeholderTextColor="#98A2B3"
                              value={qr.buttonTitle}
                              onChangeText={(v) => updateAllQuickReply(qr.id, v)}
                            />
                            <TouchableOpacity
                              style={styles.deleteIconButton}
                              onPress={() => removeAllQuickReply(qr.id)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <TrashIcon size={20} color="#98A2B3" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}

                      {allUrls.map((item, index) => (
                        <View key={item.id} style={styles.ctaItem}>
                          <View style={styles.ctaItemHeader}>
                            <Text style={styles.ctaItemLabel}>URL {index + 1}</Text>
                            <TouchableOpacity
                              style={styles.deleteIconButton}
                              onPress={() => removeAllUrl(item.id)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <TrashIcon size={20} color="#98A2B3" />
                            </TouchableOpacity>
                          </View>
                          <View style={styles.ctaItemFields}>
                            <TextInput
                              style={[styles.fieldInput, styles.ctaFieldFlex]}
                              placeholder="Button Title"
                              placeholderTextColor="#98A2B3"
                              value={item.buttonTitle}
                              onChangeText={(v) => updateAllUrl(item.id, 'buttonTitle', v)}
                            />
                            <TextInput
                              style={[styles.fieldInput, styles.ctaFieldFlex]}
                              placeholder="Enter URL"
                              placeholderTextColor="#98A2B3"
                              value={item.url}
                              onChangeText={(v) => updateAllUrl(item.id, 'url', v)}
                              keyboardType="url"
                            />
                          </View>
                        </View>
                      ))}

                      {allPhoneNumbers.map((item, index) => (
                        <View key={item.id} style={styles.ctaItem}>
                          <View style={styles.ctaItemHeader}>
                            <Text style={styles.ctaItemLabel}>Phone Number {index + 1}</Text>
                            <TouchableOpacity
                              style={styles.deleteIconButton}
                              onPress={() => removeAllPhoneNumber(item.id)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <TrashIcon size={20} color="#98A2B3" />
                            </TouchableOpacity>
                          </View>
                          <View style={styles.ctaItemFields}>
                            <TextInput
                              style={[styles.fieldInput, styles.ctaFieldFlex]}
                              placeholder="Button Title"
                              placeholderTextColor="#98A2B3"
                              value={item.buttonTitle}
                              onChangeText={(v) => updateAllPhoneNumber(item.id, 'buttonTitle', v)}
                            />
                            <View style={styles.phoneInputWrapper}>
                              <View style={styles.phonePrefix}>
                                <Text style={styles.phonePrefixText}>+91</Text>
                              </View>
                              <TextInput
                                style={styles.phoneInput}
                                placeholder="Enter Number"
                                placeholderTextColor="#98A2B3"
                                value={item.phoneNumber}
                                onChangeText={(v) =>
                                  updateAllPhoneNumber(item.id, 'phoneNumber', v)
                                }
                                keyboardType="phone-pad"
                              />
                            </View>
                          </View>
                        </View>
                      ))}

                      {allCopyCodes.map((item, index) => (
                        <View key={item.id} style={styles.ctaItem}>
                          <View style={styles.ctaItemHeader}>
                            <Text style={styles.ctaItemLabel}>Copy Code {index + 1}</Text>
                            <TouchableOpacity
                              style={styles.deleteIconButton}
                              onPress={() => removeAllCopyCode(item.id)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <TrashIcon size={20} color="#98A2B3" />
                            </TouchableOpacity>
                          </View>
                          <View style={styles.ctaItemFields}>
                            <TextInput
                              style={[styles.fieldInput, styles.ctaFieldFlex]}
                              placeholder="Button Title"
                              placeholderTextColor="#98A2B3"
                              value={item.buttonTitle}
                              onChangeText={(v) => updateAllCopyCode(item.id, 'buttonTitle', v)}
                            />
                            <TextInput
                              style={[styles.fieldInput, styles.ctaFieldFlex]}
                              placeholder="Enter Copy Code"
                              placeholderTextColor="#98A2B3"
                              value={item.copyCode}
                              onChangeText={(v) => updateAllCopyCode(item.id, 'copyCode', v)}
                            />
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Right: Template Preview */}
          <View style={styles.previewColumn}>
            <Text style={styles.previewTitle}>Preview</Text>
            <View style={styles.previewChatContainer}>
              <View style={styles.previewBubbleRow}>
                <Image
                  source={require('../../assets/images/avatar.png')}
                  style={styles.previewAvatar}
                  resizeMode="cover"
                />
                <View style={styles.previewContent}>
                  <TemplatePreviewBubble
                    templateType={templateType}
                    headerText={templateHeaderText}
                    headerMediaUrl={templateHeaderMediaUrl}
                    locationHeader={templateLocationHeader}
                    body={previewBody}
                    footer={previewFooter}
                    actions={previewActions}
                    quickReplies={previewQuickReplies}
                    carouselFormat={carouselFormat}
                    carouselMediaType={carouselMediaType}
                    carouselCards={carouselCards}
                    limitedTimeBody={limitedTimeBody}
                    limitedTimeOfferText={limitedTimeOfferText}
                    limitedTimeHeaderType={limitedTimeHeaderType}
                    maxWidth={280}
                  />
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Footer buttons */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.footerCancelButton} onPress={handleClose}>
            <Text style={styles.footerCancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.footerPrimaryButton, isLoading && styles.footerPrimaryButtonDisabled]}
            onPress={handleSubmit}
            disabled={isLoading}
          >
            <Text style={styles.footerPrimaryText}>Submit</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  sidePanelOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
  },
  sidePanel: {
    width: 1200,
    maxWidth: '100%',
    height: '100%',
    backgroundColor: '#F9FBFC',
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 24,
    shadowOffset: { width: -8, height: 0 },
    elevation: 8,
    paddingHorizontal: 32,
    paddingTop: 24,
    paddingBottom: 16,
  },
  sidePanelBody: {
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
  },
  sidePanelFormScroll: {
    flex: 1,
    minWidth: 0,
  },
  previewColumn: {
    width: 340,
    minWidth: 280,
    paddingLeft: 24,
    paddingTop: 8,
    borderLeftWidth: 1,
    borderLeftColor: '#EAECF0',
    backgroundColor: '#F9FBFC',
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#344054',
    fontFamily: '"Albert Sans"',
    marginBottom: 16,
  },
  previewChatContainer: {
    flex: 1,
    paddingVertical: 16,
  },
  previewBubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    justifyContent: 'flex-end',
  },
  previewContent: {
    flex: 1,
    minWidth: 0,
  },
  previewAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E4E7EC',
  },
  previewBubble: {
    maxWidth: '85%',
    backgroundColor: '#DCE6FF',
    borderRadius: 12,
    borderTopRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  previewBodyText: {
    fontSize: 14,
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
    lineHeight: 20,
  },
  previewFooterText: {
    fontSize: 12,
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
    marginTop: 4,
  },
  previewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#0C111D',
  },
  previewButtonIcon: {
    fontSize: 14,
  },
  previewButtonText: {
    fontSize: 14,
    color: '#4C9EDC',
    fontFamily: '"Albert Sans"',
    fontWeight: '500',
  },
  previewPlaceholder: {
    fontSize: 13,
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
    fontStyle: 'italic',
  },
  sidePanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EAECF0',
  },
  sidePanelTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#101828',
    fontFamily: 'Manrope',
  },
  sidePanelCloseButton: {
    padding: 4,
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sidePanelScroll: {
    flex: 1,
  },
  sidePanelScrollContent: {
    paddingBottom: 24,
    paddingTop: 24,
    paddingHorizontal: 8,
  },
  sidePanelContent: {
    gap: 24,
    padding: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#EAECF0',
    backgroundColor: '#FFFFFF',
  },
  fieldGroup: {
    width: '100%',
    gap: 12,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#344054',
    fontFamily: '"Albert Sans"',
  },
  fieldRequired: {
    color: '#FF0004',
  },
  fieldCharCount: {
    fontSize: 14,
    fontWeight: '500',
    color: '#98A2B3',
    fontFamily: '"Albert Sans"',
  },
  fieldInput: {
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0C111D',
    backgroundColor: '#FFFFFF',
    fontFamily: '"Albert Sans"',
    height: 44,
  },
  fieldHelperText: {
    fontSize: 13,
    color: '#98A2B3',
    fontFamily: '"Albert Sans"',
    lineHeight: 18,
  },
  dropdownWrapper: {
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    shadowColor: '#19213D',
    shadowOffset: { width: 0, height: 0.5 },
    shadowOpacity: 0.04,
    shadowRadius: 1,
    elevation: 1,
  },
  dropdownWrapperOpen: {
    borderColor: '#155A03',
    shadowColor: '#155A03',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    height: 44,
  },
  dropdownTriggerOpen: {
    borderBottomWidth: 1,
    borderBottomColor: '#EAECF0',
  },
  dropdownPlaceholder: {
    fontSize: 14,
    color: '#98A2B3',
    fontFamily: '"Albert Sans"',
  },
  dropdownValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
  },
  dropdownIcon: {
    fontSize: 10,
    color: '#A0A3BD',
  },
  dropdownIconOpen: {
    color: '#155A03',
  },
  dropdownMenu: {
    backgroundColor: '#FFFFFF',
    maxHeight: 200,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  dropdownItemSelected: {
    backgroundColor: 'rgba(218, 237, 213, 0.5)',
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#344054',
    fontFamily: '"Albert Sans"',
  },
  dropdownItemTextSelected: {
    fontWeight: '600',
    color: '#104502',
    fontFamily: '"Albert Sans"',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0C111D',
    backgroundColor: '#FFFFFF',
    fontFamily: '"Albert Sans"',
    height: 199,
    textAlignVertical: 'top',
    shadowColor: '#19213D',
    shadowOffset: { width: 0, height: 0.5 },
    shadowOpacity: 0.04,
    shadowRadius: 1,
    elevation: 1,
  },
  sampleValueRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  sampleValuePlaceholder: {
    width: 39,
    height: 44,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
    shadowColor: '#19213D',
    shadowOffset: { width: 0, height: 0.5 },
    shadowOpacity: 0.04,
    shadowRadius: 1,
    elevation: 1,
  },
  sampleValuePlaceholderText: {
    fontSize: 14,
    color: '#0C111D',
    fontFamily: '"Albert Sans"',
  },
  sampleValueInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: '600',
    color: '#0C111D',
    backgroundColor: '#FFFFFF',
    fontFamily: '"Albert Sans"',
    height: 44,
    shadowColor: '#19213D',
    shadowOffset: { width: 0, height: 0.5 },
    shadowOpacity: 0.04,
    shadowRadius: 1,
    elevation: 1,
  },
  footerTextArea: {
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#98A2B3',
    backgroundColor: '#FFFFFF',
    fontFamily: '"Albert Sans"',
    height: 90,
    textAlignVertical: 'top',
    shadowColor: '#19213D',
    shadowOffset: { width: 0, height: 0.5 },
    shadowOpacity: 0.04,
    shadowRadius: 1,
    elevation: 1,
  },
  interactiveActionOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  interactiveActionOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D0D5DD',
  },
  interactiveActionOptionSelected: {
    backgroundColor: 'rgba(218, 237, 213, 0.5)',
    borderColor: '#155A03',
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#D0D5DD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterSelected: {
    borderColor: '#155A03',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#155A03',
  },
  interactiveActionOptionText: {
    fontSize: 14,
    color: '#344054',
    fontFamily: '"Albert Sans"',
  },
  interactiveActionOptionTextSelected: {
    fontWeight: '600',
    color: '#104502',
    fontFamily: '"Albert Sans"',
  },
  ctaPanel: {
    marginTop: 16,
    padding: 20,
    backgroundColor: '#F9FBFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EAECF0',
    gap: 20,
  },
  carouselCardPanel: {
    marginTop: 12,
  },
  ctaItem: {
    gap: 12,
  },
  ctaItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  deleteIconButton: {
    padding: 6,
    marginLeft: 'auto',
  },
  ctaItemLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#344054',
    fontFamily: '"Albert Sans"',
    minWidth: 120,
  },
  ctaActionDropdown: {
    minWidth: 160,
    flex: 1,
  },
  ctaItemFields: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    alignItems: 'center',
  },
  ctaFieldFlex: {
    flex: 1,
    minWidth: 140,
  },
  phoneInputWrapper: {
    flexDirection: 'row',
    flex: 1,
    minWidth: 180,
  },
  phonePrefix: {
    height: 44,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F2F4F7',
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRightWidth: 0,
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
  },
  phonePrefixText: {
    fontSize: 14,
    color: '#344054',
    fontFamily: '"Albert Sans"',
  },
  phoneInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#0C111D',
    backgroundColor: '#FFFFFF',
    fontFamily: '"Albert Sans"',
  },
  addCtaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#D0D5DD',
    borderRadius: 10,
    backgroundColor: 'transparent',
  },
  addCtaButtonDisabled: {
    opacity: 0.5,
    borderColor: '#E4E7EC',
  },
  allAddButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  addCtaButtonIcon: {
    fontSize: 18,
    fontWeight: '600',
    color: '#155A03',
    fontFamily: '"Albert Sans"',
  },
  addCtaButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#155A03',
    fontFamily: '"Albert Sans"',
  },
  placeholderPanelText: {
    fontSize: 14,
    color: '#98A2B3',
    fontFamily: '"Albert Sans"',
    fontStyle: 'italic',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#D0D5DD',
  },
  footerCancelButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#344054',
    minWidth: 168,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerCancelText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#344054',
    fontFamily: '"Albert Sans"',
  },
  footerPrimaryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#155A03',
    minWidth: 168,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerPrimaryButtonDisabled: {
    opacity: 0.5,
  },
  footerPrimaryText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
    fontFamily: '"Albert Sans"',
  },
});

export default CreateTemplateSidePanel;
