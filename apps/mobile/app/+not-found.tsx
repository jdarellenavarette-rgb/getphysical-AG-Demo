import { Redirect } from "expo-router";

/**
 * Any address other than the home screen (for example a QR link such as
 * /q/<token> opened in a browser) lands on the app itself rather than on an
 * error page. Codes are redeemed from the in-app scanner.
 */
export default function NotFound() {
  return <Redirect href="/" />;
}
