import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { TemplateMessage, TemplateTitle, TemplateHeaderImage, WAAction } from './TemplateMessage';
import { Chip } from './templates/Chip';

type TemplateType =
  | 'TEXT'
  | 'IMAGE'
  | 'VIDEO'
  | 'DOCUMENT'
  | 'LOCATION'
  | 'BUTTON'
  | 'CAROUSEL'
  | 'LIMITED TIME OFFERS';

type CallToActionItem = {
  id: string;
  actionType: string;
  buttonTitle: string;
  phoneNumber: string;
  url: string;
  copyCode: string;
};

type QuickReplyItem = { id: string; buttonTitle: string };

type CarouselCard = {
  id: string;
  body: string;
  buttons: CallToActionItem[];
  quickReplies: QuickReplyItem[];
};

export type QuickReplyOption = { id: string; label: string };

export type TemplatePreviewBubbleProps = {
  templateType: TemplateType;
  /** Header (text) for TEXT / BUTTON */
  headerText?: string;
  /** Media URL for IMAGE / VIDEO / DOCUMENT */
  headerMediaUrl?: string;
  /** Location header for LOCATION */
  locationHeader?: string;
  body: string;
  footer: string;
  /** CTA buttons (rectangular) */
  actions: WAAction[];
  /** Quick reply chips */
  quickReplies: QuickReplyOption[];
  /** Carousel: format/header text */
  carouselFormat?: string;
  /** Carousel: 'image' | 'video' */
  carouselMediaType?: 'image' | 'video';
  /** Carousel: cards for horizontal scroll */
  carouselCards?: CarouselCard[];
  /** Limited Time: body */
  limitedTimeBody?: string;
  /** Limited Time: offer text (footer) */
  limitedTimeOfferText?: string;
  /** Limited Time: 'image' | 'video' */
  limitedTimeHeaderType?: 'image' | 'video';
  maxWidth?: number;
};

const CARD_WIDTH = 220;
const CARD_GAP = 12;

export function TemplatePreviewBubble({
  templateType,
  headerText,
  headerMediaUrl,
  locationHeader,
  body,
  footer,
  actions,
  quickReplies,
  carouselFormat,
  carouselMediaType = 'image',
  carouselCards = [],
  limitedTimeBody,
  limitedTimeOfferText,
  limitedTimeHeaderType = 'image',
  maxWidth = 300,
}: TemplatePreviewBubbleProps) {
  const HEADER_HEIGHT = 120;
  const [mediaWidth, setMediaWidth] = useState<number | null>(null);

  const handleMediaDimensions = useCallback(
    (w: number, h: number) => {
      if (h > 0) {
        const widthFromAspect = Math.round(HEADER_HEIGHT * (w / h));
        setMediaWidth(Math.min(widthFromAspect, maxWidth));
      }
    },
    [maxWidth]
  );

  useEffect(() => {
    if (!headerMediaUrl?.trim() || (templateType !== 'IMAGE' && templateType !== 'VIDEO')) {
      setMediaWidth(null);
    }
  }, [headerMediaUrl, templateType]);

  const isCarousel = templateType === 'CAROUSEL';
  const isLimitedTime = templateType === 'LIMITED TIME OFFERS';
  const isStandard =
    templateType === 'TEXT' ||
    templateType === 'IMAGE' ||
    templateType === 'VIDEO' ||
    templateType === 'DOCUMENT' ||
    templateType === 'LOCATION' ||
    templateType === 'BUTTON';

  const hasAnyContent =
    headerText?.trim() ||
    headerMediaUrl?.trim() ||
    locationHeader?.trim() ||
    body?.trim() ||
    footer?.trim() ||
    actions.length > 0 ||
    quickReplies.length > 0 ||
    (isCarousel && (carouselFormat?.trim() || carouselCards.length > 0)) ||
    (isLimitedTime && (limitedTimeBody?.trim() || limitedTimeOfferText?.trim()));

  if (!hasAnyContent) {
    return (
      <View style={styles.placeholderWrap}>
        <Text style={styles.placeholderText}>Fill in the template to see preview</Text>
      </View>
    );
  }

  if (isCarousel) {
    return (
      <View style={styles.carouselWrap}>
        {carouselFormat?.trim() ? (
          <Text style={styles.carouselFormatText}>{carouselFormat}</Text>
        ) : null}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carouselScrollContent}
          style={styles.carouselScroll}
        >
          {carouselCards.map((card) => (
            <View key={card.id} style={styles.carouselCard}>
              <View style={styles.carouselCardMedia}>
                {carouselMediaType === 'image' ? (
                  <View style={styles.mediaPlaceholder}>
                    <Text style={styles.mediaPlaceholderText}>Image</Text>
                  </View>
                ) : (
                  <View style={[styles.mediaPlaceholder, styles.videoPlaceholder]}>
                    <Text style={styles.mediaPlaceholderText}>▶</Text>
                  </View>
                )}
              </View>
              {card.body ? (
                <Text style={styles.carouselCardBody} numberOfLines={3}>
                  {card.body}
                </Text>
              ) : null}
              {card.buttons.filter((b) => b.buttonTitle.trim()).length > 0 ? (
                <View style={styles.carouselCardActions}>
                  {card.buttons
                    .filter((b) => b.buttonTitle.trim())
                    .map((cta) => (
                      <View key={cta.id} style={styles.carouselCardButton}>
                        <Text style={styles.carouselCardButtonText}>{cta.buttonTitle}</Text>
                      </View>
                    ))}
                </View>
              ) : null}
              {card.quickReplies.filter((qr) => qr.buttonTitle.trim()).length > 0 ? (
                <View style={styles.carouselCardChips}>
                  {card.quickReplies
                    .filter((qr) => qr.buttonTitle.trim())
                    .map((qr) => (
                      <Chip key={qr.id} label={qr.buttonTitle} />
                    ))}
                </View>
              ) : null}
            </View>
          ))}
        </ScrollView>
        {carouselCards.length === 0 ? (
          <Text style={styles.carouselEmptyHint}>Add cards to see carousel preview</Text>
        ) : null}
      </View>
    );
  }

  let header: React.ReactNode = null;
  let displayBody = body;
  let displayFooter = footer;

  if (isLimitedTime) {
    displayBody = limitedTimeBody ?? '';
    displayFooter = limitedTimeOfferText ?? '';
    if (limitedTimeHeaderType === 'image') {
      header = (
        <View style={styles.mediaPlaceholder}>
          <Text style={styles.mediaPlaceholderText}>Image</Text>
        </View>
      );
    } else {
      header = (
        <View style={[styles.mediaPlaceholder, styles.videoPlaceholder]}>
          <Text style={styles.mediaPlaceholderText}>▶ Video</Text>
        </View>
      );
    }
  } else if (isStandard) {
    if (templateType === 'TEXT' || templateType === 'BUTTON') {
      if (headerText?.trim()) {
        header = <TemplateTitle>{headerText}</TemplateTitle>;
      }
    } else if (
      templateType === 'IMAGE' ||
      templateType === 'VIDEO' ||
      templateType === 'DOCUMENT'
    ) {
      if (templateType === 'DOCUMENT') {
        header = (
          <View style={styles.documentPlaceholder}>
            <Text style={styles.mediaPlaceholderText}>📄 Document</Text>
            {headerMediaUrl?.trim() ? (
              <>
                <Text style={styles.documentUrl} numberOfLines={1}>
                  {headerMediaUrl}
                </Text>
                <TouchableOpacity
                  style={styles.documentOpenButton}
                  onPress={() => headerMediaUrl && Linking.openURL(headerMediaUrl)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.documentOpenText}>Open</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        );
      } else if (headerMediaUrl?.trim()) {
        header = (
          <TemplateHeaderImage
            uri={headerMediaUrl}
            height={HEADER_HEIGHT}
            type={templateType === 'VIDEO' ? 'video' : 'image'}
            onDimensions={handleMediaDimensions}
          />
        );
      } else {
        header = (
          <View style={styles.mediaPlaceholder}>
            <Text style={styles.mediaPlaceholderText}>
              {templateType === 'VIDEO' ? '▶ Video' : 'Image'}
            </Text>
          </View>
        );
      }
    } else if (templateType === 'LOCATION') {
      if (locationHeader?.trim()) {
        header = (
          <View style={styles.locationPlaceholder}>
            <Text style={styles.locationPin}>📍</Text>
            <Text style={styles.locationText}>{locationHeader}</Text>
          </View>
        );
      }
    }
  }

  const footerNode =
    displayFooter?.trim() || quickReplies.length > 0 ? (
      <View>
        {displayFooter?.trim() ? <Text style={styles.footerText}>{displayFooter}</Text> : null}
        {quickReplies.length > 0 ? (
          <View style={styles.chipsRow}>
            {quickReplies.map((qr) => (
              <Chip key={qr.id} label={qr.label || 'Reply'} />
            ))}
          </View>
        ) : null}
      </View>
    ) : null;

  const bubbleWidth =
    (templateType === 'IMAGE' || templateType === 'VIDEO') && headerMediaUrl?.trim() && mediaWidth
      ? mediaWidth
      : undefined;

  return (
    <TemplateMessage
      align="left"
      showTail={true}
      header={header}
      body={displayBody?.trim() || undefined}
      footer={footerNode}
      actions={actions.length > 0 ? actions : undefined}
      maxWidth={maxWidth}
      width={bubbleWidth}
    />
  );
}

const styles = StyleSheet.create({
  placeholderWrap: {
    padding: 20,
    alignSelf: 'flex-end',
  },
  placeholderText: {
    fontSize: 13,
    color: '#94A3B8',
    fontStyle: 'italic',
  },
  carouselWrap: {
    width: '100%',
    marginTop: 4,
  },
  carouselFormatText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  carouselScroll: {
    marginHorizontal: -4,
  },
  carouselScrollContent: {
    paddingHorizontal: 4,
    paddingBottom: 8,
    flexDirection: 'row',
  },
  carouselCard: {
    width: CARD_WIDTH,
    marginRight: CARD_GAP,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  carouselCardMedia: {
    width: '100%',
    height: 100,
    backgroundColor: '#E2E8F0',
  },
  mediaPlaceholder: {
    height: 100,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoPlaceholder: {
    backgroundColor: '#CBD5E1',
  },
  mediaPlaceholderText: {
    fontSize: 12,
    color: '#64748B',
  },
  documentPlaceholder: {
    padding: 12,
    minHeight: 80,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  documentUrl: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
    maxWidth: '100%',
  },
  documentOpenButton: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#155A03',
    borderRadius: 8,
  },
  documentOpenText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  carouselCardBody: {
    fontSize: 13,
    color: '#0F172A',
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 4,
  },
  carouselCardActions: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  carouselCardButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    alignItems: 'center',
  },
  carouselCardButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0B5FFF',
  },
  carouselCardChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 10,
    paddingBottom: 10,
  },
  carouselEmptyHint: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 8,
    fontStyle: 'italic',
  },
  locationPlaceholder: {
    padding: 12,
    backgroundColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  locationPin: {
    fontSize: 18,
  },
  locationText: {
    fontSize: 14,
    color: '#334155',
    flex: 1,
  },
  footerText: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 6,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 4,
  },
});
