import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create default categories
  const categories = [
    { name: 'Groceries', color: '#10b981' },
    { name: 'Rent/Mortgage', color: '#ef4444' },
    { name: 'Utilities', color: '#f59e0b' },
    { name: 'Transportation', color: '#3b82f6' },
    { name: 'Entertainment', color: '#8b5cf6' },
    { name: 'Dining Out', color: '#ec4899' },
    { name: 'Healthcare', color: '#14b8a6' },
    { name: 'Insurance', color: '#6366f1' },
    { name: 'Clothing', color: '#f97316' },
    { name: 'Personal Care', color: '#06b6d4' },
    { name: 'Education', color: '#84cc16' },
    { name: 'Gifts', color: '#a855f7' },
    { name: 'Other', color: '#64748b' },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: {},
      create: category,
    });
  }

  console.log('✅ Created categories');

  // Get current month
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  // Create a budget for current month
  const monthBudget = await prisma.monthBudget.upsert({
    where: { month: currentMonth },
    update: {},
    create: {
      month: currentMonth,
      totalLimit: 5000,
    },
  });

  console.log(`✅ Created budget for ${currentMonth}`);

  // Create category budgets
  const categoryBudgets = [
    { category: 'Groceries', limit: 800 },
    { category: 'Rent/Mortgage', limit: 1500 },
    { category: 'Utilities', limit: 200 },
    { category: 'Transportation', limit: 400 },
    { category: 'Entertainment', limit: 300 },
    { category: 'Dining Out', limit: 400 },
    { category: 'Healthcare', limit: 200 },
    { category: 'Insurance', limit: 300 },
    { category: 'Clothing', limit: 200 },
    { category: 'Personal Care', limit: 100 },
    { category: 'Education', limit: 200 },
    { category: 'Gifts', limit: 200 },
    { category: 'Other', limit: 200 },
  ];

  for (const budget of categoryBudgets) {
    const category = await prisma.category.findUnique({
      where: { name: budget.category },
    });

    if (category) {
      await prisma.categoryBudget.upsert({
        where: {
          monthBudgetId_categoryId: {
            monthBudgetId: monthBudget.id,
            categoryId: category.id,
          },
        },
        update: { limit: budget.limit },
        create: {
          monthBudgetId: monthBudget.id,
          categoryId: category.id,
          limit: budget.limit,
        },
      });
    }
  }

  console.log('✅ Created category budgets');

  // Create sample expenses
  const groceriesCategory = await prisma.category.findUnique({
    where: { name: 'Groceries' },
  });
  const diningCategory = await prisma.category.findUnique({
    where: { name: 'Dining Out' },
  });
  const transportCategory = await prisma.category.findUnique({
    where: { name: 'Transportation' },
  });

  if (groceriesCategory && diningCategory && transportCategory) {
    const sampleExpenses = [
      {
        date: new Date(now.getFullYear(), now.getMonth(), 5),
        description: 'Loblaws Grocery Shopping',
        amount: 125.43,
        categoryId: groceriesCategory.id,
        month: currentMonth,
      },
      {
        date: new Date(now.getFullYear(), now.getMonth(), 8),
        description: 'Metro Quick Shop',
        amount: 48.92,
        categoryId: groceriesCategory.id,
        month: currentMonth,
      },
      {
        date: new Date(now.getFullYear(), now.getMonth(), 10),
        description: 'Restaurant Dinner',
        amount: 75.00,
        categoryId: diningCategory.id,
        month: currentMonth,
      },
      {
        date: new Date(now.getFullYear(), now.getMonth(), 12),
        description: 'Gas Station Fill-up',
        amount: 65.00,
        categoryId: transportCategory.id,
        month: currentMonth,
      },
      {
        date: new Date(now.getFullYear(), now.getMonth(), 15),
        description: 'Coffee Shop',
        amount: 12.50,
        categoryId: diningCategory.id,
        month: currentMonth,
      },
    ];

    for (const expense of sampleExpenses) {
      await prisma.expense.create({ data: expense });
    }

    console.log('✅ Created sample expenses');
  }

  // Create sample accounts
  const accounts = [
    { name: 'RBC Checking', type: 'checking' },
    { name: 'RBC Savings', type: 'savings' },
    { name: 'TD RRSP', type: 'registered' },
    { name: 'BMO Credit Card', type: 'credit' },
  ];

  for (const account of accounts) {
    await prisma.account.upsert({
      where: { id: account.name },
      update: {},
      create: account,
    });
  }

  console.log('✅ Created sample accounts');

  // Create sample account snapshots
  const checkingAccount = await prisma.account.findFirst({
    where: { name: 'RBC Checking' },
  });
  const savingsAccount = await prisma.account.findFirst({
    where: { name: 'RBC Savings' },
  });
  const rrspAccount = await prisma.account.findFirst({
    where: { name: 'TD RRSP' },
  });
  const creditAccount = await prisma.account.findFirst({
    where: { name: 'BMO Credit Card' },
  });

  if (checkingAccount && savingsAccount && rrspAccount && creditAccount) {
    const snapshots = [
      {
        accountId: checkingAccount.id,
        date: new Date(now.getFullYear(), now.getMonth(), 1),
        balance: 3500.00,
      },
      {
        accountId: savingsAccount.id,
        date: new Date(now.getFullYear(), now.getMonth(), 1),
        balance: 15000.00,
      },
      {
        accountId: rrspAccount.id,
        date: new Date(now.getFullYear(), now.getMonth(), 1),
        balance: 45000.00,
      },
      {
        accountId: creditAccount.id,
        date: new Date(now.getFullYear(), now.getMonth(), 1),
        balance: -850.00,
      },
    ];

    for (const snapshot of snapshots) {
      await prisma.accountSnapshot.create({ data: snapshot });
    }

    console.log('✅ Created sample account snapshots');
  }

  console.log('🎉 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
