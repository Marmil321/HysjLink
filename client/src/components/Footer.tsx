import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <p className={styles.text}>HysjLink · internal tool</p>
      <p className={styles.text}>Questions? Ask in #it-help</p>
    </footer>
  );
}
