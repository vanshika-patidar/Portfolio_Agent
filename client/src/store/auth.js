import { create } from 'zustand'

const useAuth = create((set) => ({
  token: localStorage.getItem('token') || '',
  user: null,
  setAuth: ({ token, user }) => {
    if (token) localStorage.setItem('token', token)
    set({ token, user })
  },
  logout: () => {
    localStorage.removeItem('token')
    set({ token: '', user: null })
  }
}))

export default useAuth


