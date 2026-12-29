type Props = { reset: () => void; className?: string | undefined; label?: string }

export default function ResetFilters({ reset, className, label = 'Xóa lọc' }: Props) {
  return (
    <button
      type='button'
      className={className}
      onClick={(event) => {
        // Return keyboard users to the lookup field without summoning a touch keyboard.
        if (event.detail === 0)
          event.currentTarget.closest('section,main')?.querySelector<HTMLInputElement>('input[data-lookup]')?.focus()
        reset()
      }}
    >
      {label}
    </button>
  )
}
