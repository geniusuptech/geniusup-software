# GeniusUp Crew Skeleton

This is the project skeleton for the GeniusUp Co-ordinators dashboard. It's built to be the base for our dev crew to work from. Everything here is ready for you to plug in your specific parts add pages and connect to the backend.

## 🛠 For the Crew
To keep our PRs clean and the code easy to read, please follow these rules:

- **Use the Components**: We already have `StatCard`, `StatusBadge`, and layout components. Please use them instead of building new ones from scratch to keep the design consistent.
- **Your Tasks**: Stick to your delegated responsibilities. If you are handling Financial Aid logic, focus your work in those areas.
- **Test Your Data**: If you're building a new database feature, test your mock data in `data.ts` locally first to make sure the filters and UI don't break.
- **Add Your Own Stuff**: This is a skeleton. Feel free to add the specific features or obligations you were assigned.

## ⚡ What’s in the Skeleton?
- **Support Page**: Functional filters (Status, Priority, Type) and a "Simulate Incoming" alert for testing.
- **Partners Page**: A grid of our current 6 organizations and a working "New Partner" registration simulation.
- **Shared Layout**: Navigation sidebar and a header with user profiles.
- **Data Structures**: Check `types.ts` before you add new data to make sure it matches our format.

## 🔌 Ready to Plug In
The UI is finished and the logic is simulated with local state. When you're ready, just replace the mock data calls in `SupportPage.tsx` and `PartnersPage.tsx` with your actual API hooks.

---
*Let's build something great.*