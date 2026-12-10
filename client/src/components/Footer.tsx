import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <p className={styles.text}>HysjLink · tool for sending secrets</p>
      <p className={styles.text}>Questions? create a github issue</p>
    </footer>
  );
}
