/** Why the shell asked the top dialog to close. */
export type DismissReason = 'escape' | 'backdrop';

/**
 * Slot content that wants a say when the shell asks it to go away.  The shell simply hides
 * content that doesn't implement this.
 */
export interface DismissibleContent
{
  requestDismiss(reason: DismissReason): void;
}

export function isDismissible(content: any): content is DismissibleContent
{
  return !! content && (typeof content.requestDismiss === 'function');
}
