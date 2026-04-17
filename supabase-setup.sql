-- =============================================
-- 每日打卡 - Supabase 数据库初始化脚本
-- 在 Supabase Dashboard → SQL Editor 中执行
-- =============================================

-- 1. 创建用户数据表（每个用户一行，存储完整打卡数据）
create table if not exists user_data (
  id uuid references auth.users(id) on delete cascade primary key,
  data jsonb default '{}'::jsonb,
  updated_at timestamptz default now()
);

-- 2. 开启行级安全策略 (RLS)
alter table user_data enable row level security;

-- 3. 用户只能操作自己的数据
create policy "Users can view own data"
  on user_data for select
  using (auth.uid() = id);

create policy "Users can insert own data"
  on user_data for insert
  with check (auth.uid() = id);

create policy "Users can update own data"
  on user_data for update
  using (auth.uid() = id);

-- 4. 自动更新 updated_at 时间戳
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger user_data_updated_at
  before update on user_data
  for each row execute function update_updated_at();