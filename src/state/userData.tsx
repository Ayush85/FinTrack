import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  EMPTY_USER_DATA,
  UserData,
  loadUserData,
  saveUserData,
} from '../services/userData';

interface UserDataContextValue {
  data: UserData;
  loaded: boolean;
  /** Applies a change and saves it. */
  change: (fn: (data: UserData) => UserData) => void;
}

const UserDataContext = createContext<UserDataContextValue>({
  data: EMPTY_USER_DATA,
  loaded: true,
  change: () => {},
});

export const UserDataProvider: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const [data, setData] = useState<UserData>(EMPTY_USER_DATA);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadUserData()
      .then(setData)
      .finally(() => setLoaded(true));
  }, []);

  const change = useCallback((fn: (d: UserData) => UserData) => {
    setData(prev => {
      const next = fn(prev);
      saveUserData(next).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(() => ({data, loaded, change}), [data, loaded, change]);
  return (
    <UserDataContext.Provider value={value}>
      {children}
    </UserDataContext.Provider>
  );
};

export const useUserData = () => useContext(UserDataContext);
