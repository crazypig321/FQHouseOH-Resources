import DefaultTheme from 'vitepress/theme'
import Layout from './Layout.vue'
import ResourceCatalog from './ResourceCatalog.vue'
import ResourceSubmit from './ResourceSubmit.vue'
import DeepSeekGenerator from './DeepSeekGenerator.vue'
import DisclaimerModal from './DisclaimerModal.vue'
import CommunityBoard from './CommunityBoard.vue'
import GiscusComments from './GiscusComments.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }: { app: { component: (name: string, comp: unknown) => void } }) {
    app.component('ResourceCatalog', ResourceCatalog)
    app.component('ResourceSubmit', ResourceSubmit)
    app.component('DeepSeekGenerator', DeepSeekGenerator)
    app.component('DisclaimerModal', DisclaimerModal)
    app.component('CommunityBoard', CommunityBoard)
    app.component('GiscusComments', GiscusComments)
  }
}
