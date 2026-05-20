import { BANK_ID, TRANSFER_MODES } from '@/config/constants'

/**
 * Determines whether a transfer is intrabank (same bank) or interbank.
 * @param {string} destinationBankId
 * @returns {{ isInternal: boolean, availableModes: string[] }}
 */
export function classifyTransfer(destinationBankId) {
  const isInternal = destinationBankId === BANK_ID

  const availableModes = isInternal
    ? [TRANSFER_MODES.INTERNAL]
    : [TRANSFER_MODES.IMPS, TRANSFER_MODES.NEFT]

  return { isInternal, availableModes }
}

/**
 * Validates that the chosen mode matches the transfer type.
 * @param {string} mode
 * @param {boolean} isInternal
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateTransferMode(mode, isInternal) {
  if (isInternal && mode !== TRANSFER_MODES.INTERNAL) {
    return { valid: false, error: 'Same-bank transfers must use Internal mode' }
  }
  if (!isInternal && mode === TRANSFER_MODES.INTERNAL) {
    return { valid: false, error: 'Internal mode cannot be used for interbank transfers' }
  }
  return { valid: true }
}
