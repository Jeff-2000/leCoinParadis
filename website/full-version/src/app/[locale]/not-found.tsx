import {MessageMain,ScreenMessage} from '@/components/shell/ScreenMessage';
import styles from './smoke.module.css';

// The boundary receives no params, so both languages render statically and the
// layout's html lang shows one of them. This keeps the boundary free of client code.
export default function NotFound() {
  return <MessageMain>
    <div className={styles.fr}><ScreenMessage kind="missing" french bare/></div>
    <div className={styles.en}><ScreenMessage kind="missing" french={false} bare/></div>
  </MessageMain>;
}
