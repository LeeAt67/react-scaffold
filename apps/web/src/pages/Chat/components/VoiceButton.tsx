import * as React from 'react'
import { Mic, MicOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { IconButton } from '@yes/ui'

/**
 * VoiceButton — 语音录制按钮
 *
 * 封装自 IconButton → Button
 */
export interface VoiceButtonProps {
  /** 是否正在录音 */
  recording: boolean
  /** 切换录音 */
  onToggle: () => void
  /** 是否禁用 */
  disabled?: boolean
}

const VoiceButton: React.FC<VoiceButtonProps> = ({
  recording,
  onToggle,
  disabled = false,
}) => {
  const { t } = useTranslation()

  return (
    <IconButton
      label={recording ? t('voice.stop') : t('voice.start')}
      onClick={onToggle}
      disabled={disabled}
    >
      {recording ? (
        <MicOff className="h-4 w-4 text-destructive" />
      ) : (
        <Mic className="h-4 w-4" />
      )}
    </IconButton>
  )
}
VoiceButton.displayName = 'VoiceButton'

export { VoiceButton }
