import { useEffect, useRef, useState, type ReactNode } from 'react'
import { focusRing, primaryButton, quietButton } from './styles'

/** Every value typed or chosen inside the dialog, as one comparable string. */
function readFields(root: HTMLElement): string {
  return [...root.querySelectorAll<HTMLInputElement>('input, textarea, select')]
    .map((field) => (field.type === 'checkbox' ? String(field.checked) : field.value))
    .join('\u0000')
}
