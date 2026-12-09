import { createContext } from "react";
import { iosScreen } from "@/components/imessage/ios-messages-app";

/**
 * The iPhone screen's height in points. Normally the real 874; a close-up crop (the branded demo videos)
 * renders a shorter screen so the phone can be shown much larger while keeping the header and the composer.
 */
export const IosScreenHeight = createContext<number>(iosScreen.height);
