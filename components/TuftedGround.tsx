import type { ReactNode } from 'react'

import styles from './TuftedGround.module.css'

/**
 * Lays its content on a free-form tufted rug that runs off both sides of the
 * screen, carved with one long wandering line (the look of the rug called AR).
 * The rug's top edge rises to the right, behind whatever sits above it, so the
 * page around it needs `isolate overflow-x-clip`.
 */
export default function TuftedGround({ children }: { children: ReactNode }) {
  return (
    <div className={styles.lay}>
      <div aria-hidden="true" className={styles.rug}>
        <div className={styles.depth} />
        <div className={styles.face} />
      </div>
      {children}
    </div>
  )
}
