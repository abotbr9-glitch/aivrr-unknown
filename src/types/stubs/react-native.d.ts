declare module 'react-native' {
  export const View: any; export const Text: any; export const ScrollView: any;
  export const Pressable: any; export const TextInput: any; export const Image: any;
  export const Switch: any; export const ActivityIndicator: any; export const Modal: any;
  export const FlatList: any; export const SafeAreaView: any; export const KeyboardAvoidingView: any;
  export const StyleSheet: { create<T>(s: T): T; flatten(s: any): any; hairlineWidth: number };
  export const I18nManager: { isRTL: boolean; allowRTL(b: boolean): void; forceRTL(b: boolean): void };
  export const PanResponder: { create(cfg: any): { panHandlers: any } };
  export const Dimensions: { get(d: string): { width: number; height: number } };
  export const Alert: { alert(t: string, m?: string, b?: any[]): void };
  export const Share: { share(c: any): Promise<any> };
  export const Linking: { openURL(u: string): Promise<any> };
  export const Platform: { OS: string };
}
