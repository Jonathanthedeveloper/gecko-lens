import { SafeAreaView as RNSafeAreaView } from 'react-native-safe-area-context'
import { withUniwind } from 'uniwind'

/** SafeAreaView that accepts Uniwind `className`. */
export const SafeAreaView = withUniwind(RNSafeAreaView)
