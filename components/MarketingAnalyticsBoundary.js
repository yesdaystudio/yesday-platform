import MarketingAnalytics from './MarketingAnalytics'
import {marketingAnalyticsEnabled} from '../lib/analyticsServer'
export default function MarketingAnalyticsBoundary(){return <MarketingAnalytics enabled={marketingAnalyticsEnabled()} />}
