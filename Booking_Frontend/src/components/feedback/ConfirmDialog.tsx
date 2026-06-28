import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui'
import { Trash2, CheckCircle2 } from 'lucide-react'
import { cn } from '@/utils'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmText?: string
  cancelText?: string
  variant?: 'default' | 'destructive'
  isLoading?: boolean
  onConfirm: () => void
  onCancel?: () => void
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'default',
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const isDestructive = variant === 'destructive'
  const Icon = isDestructive ? Trash2 : CheckCircle2

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px] rounded-2xl gap-0 p-0 overflow-hidden">
        {/* Header with icon */}
        <div className={cn(
          'flex flex-col items-center gap-3 p-6 pb-4 text-center',
          isDestructive ? 'bg-danger/5' : 'bg-primary/5'
        )}>
          <div className={cn(
            'flex h-14 w-14 items-center justify-center rounded-2xl',
            isDestructive ? 'icon-gradient-red' : 'icon-gradient-primary'
          )}>
            <Icon className="h-7 w-7 text-white" />
          </div>
          <DialogHeader className="space-y-1">
            <DialogTitle className="text-base font-bold">{title}</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed">
              {description}
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Actions */}
        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 p-4 border-t border-border/60">
          <Button
            variant="outline"
            className="flex-1 rounded-xl"
            onClick={() => {
              onCancel?.()
              onOpenChange(false)
            }}
            disabled={isLoading}
          >
            {cancelText}
          </Button>
          <Button
            variant={isDestructive ? 'destructive' : 'default'}
            className="flex-1 rounded-xl gap-2"
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading && (
              <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            )}
            {confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
