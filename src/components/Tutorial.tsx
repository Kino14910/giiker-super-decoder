import { createSignal, Show } from 'solid-js'

export default function Tutorial() {
  const [open, setOpen] = createSignal(true)
  return (
    <div class='bg-white rounded-xl shadow-lg overflow-hidden'>
      <button
        type='button'
        onClick={() => setOpen(!open())}
        class='w-full flex items-center justify-between px-6 py-4 text-left font-semibold text-gray-700 hover:bg-gray-50 transition-colors'
        aria-expanded={open()}
      >
        <span>游戏说明</span>
        <span
          class={`text-gray-400 transition-transform duration-200 ${open() ? 'rotate-180' : ''}`}
        >
          ▼
        </span>
      </button>

      <Show when={open()}>
        <div class='px-6 pb-6 space-y-5 text-sm text-gray-600 leading-relaxed'>
          <section>
            <h3 class='font-semibold text-gray-800 mb-1.5'>玩法</h3>
            <ol class='list-decimal list-inside space-y-1'>
              <li>系统随机生成一串隐藏的颜色密码。</li>
              <li>把下方颜色<strong>拖拽</strong>到槽位中（支持鼠标与触屏），或点击颜色自动填入首个空槽。</li>
              <li>点击已填入的槽位可以取消该颜色，重新选择。</li>
              <li>填满所有槽位后自动判定并给出反馈，在次数用尽前猜出完整密码即获胜。</li>
              <li>键盘党：数字键 1-8 选色，Backspace 撤销最后一格。</li>
              <li>进度自动保存在本地，刷新或关闭页面后可继续本局。</li>
            </ol>
          </section>

          <section>
            <h3 class='font-semibold text-gray-800 mb-1.5'>反馈钉怎么看</h3>
            <ul class='space-y-1.5'>
              <li class='flex items-center gap-2'>
                <span class='inline-block w-3.5 h-3.5 rounded-full bg-green-500 shrink-0' />
                绿色钉：有一颗颜色<strong>和位置都正确</strong>。
              </li>
              <li class='flex items-center gap-2'>
                <span class='inline-block w-3.5 h-3.5 rounded-full bg-blue-500 shrink-0' />
                蓝色钉：有一颗颜色正确，但<strong>位置不对</strong>。
              </li>
              <li class='flex items-center gap-2'>
                <span class='inline-block w-3.5 h-3.5 rounded-full bg-gray-200 border border-gray-300 shrink-0' />
                灰钉：该颜色不在密码中。
              </li>
            </ul>
            <p class='mt-1.5 text-gray-500'>
              注意：反馈钉与槽位<strong>没有一一对应关系</strong>——钉子的数量就是全部线索，不透露具体是哪颗颜色获得了反馈。
            </p>
          </section>

          <section>
            <h3 class='font-semibold text-gray-800 mb-1.5'>难度如何递增</h3>
            <ul class='list-disc list-inside space-y-1'>
              <li>每 3 关增加 1 个槽位（4 → 5 → 6 → 7）。</li>
              <li>每 2 关增加 1 种可选颜色（4 → 8 封顶）。</li>
              <li>第 4 关起密码<strong>允许重复颜色</strong>，解空间从排列变为笛卡尔积，反馈也更难解读。</li>
              <li>猜测次数按信息论模型收紧：解空间越大，单次猜测需要获得的信息越多，次数预算相对越少。</li>
            </ul>
          </section>

          <section>
            <h3 class='font-semibold text-gray-800 mb-1.5'>技巧</h3>
            <ul class='list-disc list-inside space-y-1'>
              <li>前几轮尽量覆盖多种颜色，先缩小「用了哪些颜色」的范围。</li>
              <li>利用灰钉排除颜色，比盲目排列更高效。</li>
              <li>固定已确认的绿钉位置，只对剩余槽位做排列尝试。</li>
              <li>允许重复的关卡中，别忘了密码里同一颜色可能出现多次。</li>
            </ul>
          </section>
        </div>
      </Show>
    </div>
  )
}
