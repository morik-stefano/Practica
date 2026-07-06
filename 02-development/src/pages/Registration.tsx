import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { PHONE_REGEX, CODE_REGEX } from '@/utils/constants';
import styles from './Registration.module.css';

type Step = 'phone' | 'code';

export const RegistrationPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, error, requestCode, verifyCode, clearError } = useAuthStore();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer((t) => t - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  const handleRequestCode = async () => {
    clearError();
    setPhoneError(null);

    if (!PHONE_REGEX.test(phone)) {
      setPhoneError('Введите номер в формате: +79991234567');
      return;
    }

    try {
      const { resendAfter } = await requestCode(phone);
      setTimer(resendAfter);
      setStep('code');
    } catch {
      // error is set in store
    }
  };

  const handleVerifyCode = async () => {
    clearError();
    setCodeError(null);

    if (!CODE_REGEX.test(code)) {
      setCodeError('Код должен содержать 4–6 цифр');
      return;
    }

    try {
      await verifyCode(phone, code);
      navigate('/', { replace: true });
    } catch {
      // error is set in store
    }
  };

  const handleResendCode = async () => {
    if (timer > 0) return;
    await handleRequestCode();
  };

  if (isAuthenticated) return null;

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Апекс</h1>
        <p className={styles.subtitle}>Картинг-центр</p>

        {step === 'phone' ? (
          <>
            <h2 className={styles.heading}>Вход</h2>
            <p className={styles.description}>Введите номер телефона для входа или регистрации</p>
            <input
              type="tel"
              inputMode="tel"
              className={styles.input}
              placeholder="+79991234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isLoading}
              autoFocus
            />
            {phoneError && <p className={styles.error}>{phoneError}</p>}
            {error && <p className={styles.error}>{error}</p>}
            <button
              className={styles.button}
              onClick={handleRequestCode}
              disabled={isLoading || !phone}
            >
              {isLoading ? 'Отправка…' : 'Получить код'}
            </button>
          </>
        ) : (
          <>
            <h2 className={styles.heading}>Код из SMS</h2>
            <p className={styles.description}>
              Код отправлен на номер <strong>{phone}</strong>
            </p>
            <input
              type="text"
              inputMode="numeric"
              className={styles.input}
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              disabled={isLoading}
              autoFocus
              maxLength={6}
            />
            {codeError && <p className={styles.error}>{codeError}</p>}
            {error && <p className={styles.error}>{error}</p>}
            <button
              className={styles.button}
              onClick={handleVerifyCode}
              disabled={isLoading || code.length < 4}
            >
              {isLoading ? 'Проверка…' : 'Подтвердить'}
            </button>

            <div className={styles.resend}>
              {timer > 0 ? (
                <span className={styles.timer}>Отправить повторно через {timer}с</span>
              ) : (
                <button className={styles.resendButton} onClick={handleResendCode}>
                  Отправить код повторно
                </button>
              )}
            </div>

            <button
              className={styles.backLink}
              onClick={() => {
                setStep('phone');
                setCode('');
                clearError();
              }}
            >
              ← Назад к номеру телефона
            </button>
          </>
        )}
      </div>
    </div>
  );
};