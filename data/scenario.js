/* Сценарий главы «До весны». JSON-совместимый объект: без функций.
   Тексты стартовых сцен, погоды, концовок и дневника — из черновика Егора. */
window.SCENARIO = {
  meta: {
    title: "Паломничество",
    chapter: "До весны",
    startEvent: "temple_start",
    solHours: 20,
    startHour: 1,
    startCharge: 100,
    maxCharge: 100,
    maxReserve: 40,
    reserveGain: 40,
    waterFactor: 1.35,
    lowCharge: 12,
    saveKey: "kompleks-do-vesny-v1",
    diary: "Я пришла за дорогой к Вратам. Нашлась пока только тропа к хранилищу. Завтра пойду дальше."
  },

  nodes: [
    { id: "temple", title: "Храм", x: 18, y: 72, startKnown: true },
    { id: "trail", title: "Тропа", x: 50, y: 46, startKnown: false },
    { id: "storehouse", title: "Хранилище", x: 82, y: 22, startKnown: false }
  ],

  routes: [
    { id: "to_trail", from: "temple", to: "trail", revealWith: "trail" },
    { id: "to_store", from: "trail", to: "storehouse", revealWith: "storehouse" },
    { id: "back", from: "storehouse", to: "temple", revealWith: "storehouse", returning: true }
  ],

  events: [
    {
      id: "temple_start",
      node: "temple",
      title: "Храм",
      text: "Ивэй проснулась от того, что ветер перестал выть над поселением. Под защитой храма воздух был тёплым; снаружи на крыши всё ещё сыпался серый полевой снег. Ивэй собиралась продолжить паломничество: ученики Рибху добывали части будущего посоха по дороге к Вратам. У выхода Васто Лей проверяла крепления на маленькой тележке. Ремонт и доставка припасов были её обычной работой.\n\n— Эна ушла за припасами до метели. Обещала вернуться ещё два часа назад. Ты же всё равно собиралась посмотреть на дорогу? Сходишь встретить её? Я пока приготовлю всё, чтобы вас принять.\n\nЛей щёлкнула по индикатору на запястье Ивэй. Его полоска вспыхнула.\n— Пока горит — стабилизатор держит Поле подальше от тебя. У воды особенно следи за зарядом: весной там всё меняется первым.",
      choices: [
        {
          id: "ask_path",
          label: "Попросить Лей объяснить дорогу",
          hint: "Запомнить безопасный обход",
          effects: { hours: 1, set: { askedPath: true, knowsSafePath: true } },
          next: "temple_hub"
        },
        {
          id: "take_reserve",
          label: "Проверить заряд и взять запас",
          hint: "Резерв можно потратить позже",
          effects: { hours: 2, reserve: 40, set: { tookReserve: true } },
          next: "temple_hub"
        },
        {
          id: "depart_now",
          label: "Отправиться сразу",
          hint: "Лей остаётся у храма",
          effects: { hours: 0, set: { departed: true }, reveal: ["trail"] },
          next: "trail_fork"
        }
      ]
    },

    {
      id: "temple_hub",
      node: "temple",
      title: "Храм",
      text: "Лей кивнула и вернулась к тележке. У выхода ещё можно задержаться — или уже выйти на склон.",
      variants: [
        {
          when: [{ flag: "askedPath", op: "eq", value: true }],
          text: "Лей коротко показала сухой обход и метки на старом знаке. Заряд ещё можно проверить — или сразу выйти."
        },
        {
          when: [{ flag: "tookReserve", op: "eq", value: true }],
          text: "Запасной заряд лёг в поясной карман. Лей всё ещё может объяснить дорогу, если спросить."
        },
        {
          when: [{ flag: "askedPath", op: "eq", value: true }, { flag: "tookReserve", op: "eq", value: true }],
          text: "Лей отметила обход и помогла закрепить запасной диск. Больше у храма задерживаться незачем: Эна всё ещё не вернулась."
        }
      ],
      choices: [
        {
          id: "ask_path_later",
          label: "Попросить Лей объяснить дорогу",
          hint: "Запомнить безопасный обход",
          requires: [{ flag: "askedPath", op: "eq", value: false, reason: "Лей уже объяснила дорогу" }],
          effects: { hours: 1, set: { askedPath: true, knowsSafePath: true } },
          next: "temple_hub"
        },
        {
          id: "take_reserve_later",
          label: "Проверить заряд и взять запас",
          hint: "Резерв можно потратить позже",
          requires: [{ flag: "tookReserve", op: "eq", value: false, reason: "Запас уже взят" }],
          effects: { hours: 2, reserve: 40, set: { tookReserve: true } },
          next: "temple_hub"
        },
        {
          id: "depart_after_prep",
          label: "Отправиться к тропе",
          hint: "Лей остаётся готовить помощь у храма",
          effects: { set: { departed: true }, reveal: ["trail"] },
          next: "trail_fork"
        }
      ]
    },

    {
      id: "trail_fork",
      node: "trail",
      title: "Тропа",
      text: "За краем поселения серый склон тянулся вверх, к замёрзшему озеру. Храм, озеро и хранилище находились в одной соте Леса, под общим световым куполом. Там, где вчера в пепле светилась метка, теперь пробивались тонкие зелёные побеги. Ивэй приложила ладонь к земле. Влажная. До весны оставалось совсем немного. В стороне от тропы закачался старый дорожный знак.",
      choices: [
        {
          id: "path_water",
          label: "Идти знакомой короткой тропой у воды",
          hint: "Быстрее, выше расход заряда",
          effects: {
            hours: 2,
            move: { baseCharge: 14, water: true },
            set: { visitedStorehouse: true, enaCondition: "injured" },
            reveal: ["storehouse"]
          },
          next: "storehouse_arrive"
        },
        {
          id: "path_dry",
          label: "Обойти по сухому склону",
          hint: "Дольше, меньше расход защиты",
          effects: {
            hours: 4,
            move: { baseCharge: 8, water: false },
            fieldBump: 0,
            set: { visitedStorehouse: true, enaCondition: "injured", tookDrySlope: true },
            reveal: ["storehouse"]
          },
          next: "storehouse_arrive"
        },
        {
          id: "path_marked",
          label: "Следовать отмеченной тропе",
          hint: "Компромисс по времени и заряду",
          requires: [{ flag: "knowsSafePath", op: "eq", value: true, reason: "Лей не отмечала этот обход" }],
          effects: {
            hours: 3,
            move: { baseCharge: 10, water: false },
            set: { visitedStorehouse: true, enaCondition: "injured" },
            reveal: ["storehouse"]
          },
          next: "storehouse_arrive"
        },
        {
          id: "trail_wait_help",
          label: "Укрыться у знака и вызвать Лей",
          hint: "Безопасный выход, если склон уже не пройти",
          requires: [{ resource: "charge", op: "lte", value: 20, reason: "Заряда ещё хватает, чтобы идти дальше" }],
          effects: { hours: 3, charge: -2, set: { waited: true, enaSafe: true, contactedTemple: true } },
          next: "wait_shelter"
        }
      ]
    },

    {
      id: "storehouse_arrive",
      node: "storehouse",
      title: "Хранилище",
      text: "Возле двери лежала тележка с вывернутым колесом. Эна сидела в углублении под стеной и обхватила колено руками. Ивэй, как и другие люми, улавливала настроение не только по лицу и голосу, но и по запаху. От Эны пахло тревогой.\n— Ну вот. Ты тоже решила у меня заночевать?\n— А ты почему назад не пошла?\n— Да я из-за этой дряни ногу неудачно поставила. Ждала, пока отпустит.\nВ хранилище остались несколько свёртков с припасами. Проход к ним ещё открыт.",
      choices: [
        {
          id: "help_ena",
          label: "Сначала помочь Эне",
          hint: "Проверить, может ли идти",
          effects: {
            hours: 2,
            charge: -2,
            set: { helpedEna: true, enaCondition: "supported" }
          },
          next: "storehouse_hub"
        },
        {
          id: "repair_cart",
          label: "Осмотреть тележку вместе с Эной",
          hint: "Нужны время, руки и простой инструмент",
          requires: [
            { resource: "hoursLeft", op: "gte", value: 6, reason: "На ремонт и обратную дорогу не хватит часов сола" },
            { anyChargeOrReserve: 10, reason: "Мало заряда и резерва, чтобы возиться с колесом снаружи" }
          ],
          effects: {
            hours: 3,
            charge: -4,
            set: { cartFixed: true }
          },
          effectsIf: [
            {
              when: [{ flag: "helpedEna", op: "eq", value: false }],
              effects: { hours: 1 }
            }
          ],
          next: "storehouse_hub"
        },
        {
          id: "move_supplies",
          label: "Перенести часть припасов в укрытие",
          hint: "Сохранить груз и не бросать Эну без разговора",
          effects: {
            hours: 2,
            charge: -3,
            set: { movedSupplies: true }
          },
          effectsIf: [
            {
              when: [{ flag: "helpedEna", op: "eq", value: false }],
              effects: { set: { enaCondition: "sheltered" } }
            }
          ],
          next: "storehouse_hub"
        }
      ]
    },

    {
      id: "storehouse_hub",
      node: "storehouse",
      title: "Хранилище",
      text: "Ветер за стеной стал плотнее. Ещё можно успеть одно дело — или выйти на склон, пока тропа читается.",
      variants: [
        {
          when: [{ flag: "helpedEna", op: "eq", value: true }],
          text: "Эна перевязала колено и пробует встать. Тележка всё ещё лежит с вывернутым колесом."
        },
        {
          when: [{ flag: "cartFixed", op: "eq", value: true }],
          text: "Колесо село на место. Эна смотрит на склон и бережёт ногу: без помощи ей будет трудно идти."
        },
        {
          when: [{ flag: "movedSupplies", op: "eq", value: true }],
          text: "Часть свёртков укрыта под стеной. Эна согласилась не оставаться одна у двери и ждёт, что решит Ивэй."
        },
        {
          when: [{ flag: "helpedEna", op: "eq", value: true }, { flag: "cartFixed", op: "eq", value: true }],
          text: "Эна уже опирается на плечо Ивэй осторожнее. Колесо снова держит ось, хотя тележка скрипит. Пора решать, как возвращаться."
        }
      ],
      choices: [
        {
          id: "help_ena_later",
          label: "Помочь Эне и проверить ногу",
          requires: [{ flag: "helpedEna", op: "eq", value: false, reason: "Эне уже помогли" }],
          effects: { hours: 2, charge: -2, set: { helpedEna: true, enaCondition: "supported" } },
          next: "storehouse_hub"
        },
        {
          id: "repair_cart_later",
          label: "Починить тележку вместе с Эной",
          requires: [
            { flag: "cartFixed", op: "eq", value: false, reason: "Тележка уже на ходу" },
            { resource: "hoursLeft", op: "gte", value: 6, reason: "На ремонт и обратную дорогу не хватит часов сола" },
            { anyChargeOrReserve: 10, reason: "Мало заряда и резерва, чтобы возиться с колесом снаружи" }
          ],
          effects: { hours: 3, charge: -4, set: { cartFixed: true } },
          effectsIf: [
            { when: [{ flag: "helpedEna", op: "eq", value: false }], effects: { hours: 1 } }
          ],
          next: "storehouse_hub"
        },
        {
          id: "move_supplies_later",
          label: "Перенести часть припасов в укрытие",
          requires: [{ flag: "movedSupplies", op: "eq", value: false, reason: "Часть свёртков уже в укрытии" }],
          effects: { hours: 2, charge: -3, set: { movedSupplies: true } },
          effectsIf: [
            { when: [{ flag: "helpedEna", op: "eq", value: false }], effects: { set: { enaCondition: "sheltered" } } }
          ],
          next: "storehouse_hub"
        },
        {
          id: "face_weather",
          label: "Выйти на склон: погода меняется",
          hint: "Дальше — обратная дорога",
          effects: { hours: 1, set: { weatherArrived: true } },
          next: "weather_arrive"
        }
      ]
    },

    {
      id: "weather_arrive",
      node: "storehouse",
      title: "Обратная дорога",
      text: "Склон потемнел, словно над ним опустился новый купол. Ветер шёл с озера и нёс снежную крупу. Под ногами уже журчала талая полевая вода.\n— Видишь? — Эна показала на тропу. — Утром она была сухая.\nИвэй посмотрела на индикатор. Поле росло, вместе с ним и расход заряда. Перейти склон ещё можно, но груз и больная нога делали путь медленнее.",
      choices: [
        {
          id: "return_now",
          label: "Возвращаться прямо сейчас вместе с Эной",
          hint: "Груз — только если тележка на ходу",
          requires: [
            { resource: "hoursLeft", op: "gte", value: 3, reason: "До конца сола не хватит времени на прямой возврат" }
          ],
          effects: {
            hours: 3,
            move: { baseCharge: 12, water: true },
            set: { returned: true, enaSafe: true, enaCondition: "safe" }
          },
          effectsIf: [
            { when: [{ flag: "helpedEna", op: "eq", value: false }], effects: { hours: 1, charge: -4 } },
            { when: [{ flag: "cartFixed", op: "eq", value: true }], effects: { hours: 1, charge: -3, set: { cargo: "all" } } },
            { when: [{ flag: "cartFixed", op: "eq", value: false }, { flag: "movedSupplies", op: "eq", value: true }], effects: { set: { cargo: "part" } } },
            { when: [{ flag: "cartFixed", op: "eq", value: false }, { flag: "movedSupplies", op: "eq", value: false }], effects: { set: { cargo: "none" } } }
          ],
          next: "return_gate"
        },
        {
          id: "return_detour",
          label: "Пойти длинным отмеченным обходом",
          hint: "Если путь известен и хватает времени и заряда",
          requires: [
            { flag: "knowsSafePath", op: "eq", value: true, reason: "Обход не отмечен: Лей не объясняла дорогу" },
            { resource: "hoursLeft", op: "gte", value: 5, reason: "На длинный обход не хватит часов сола" }
          ],
          effects: {
            hours: 4,
            move: { baseCharge: 11, water: false },
            set: { returned: true, enaSafe: true, enaCondition: "safe" }
          },
          effectsIf: [
            { when: [{ flag: "helpedEna", op: "eq", value: true }], effects: { hours: 0 } },
            { when: [{ flag: "helpedEna", op: "eq", value: false }], effects: { hours: 1, charge: -3 } },
            { when: [{ flag: "cartFixed", op: "eq", value: true }], effects: { hours: 1, charge: -2, set: { cargo: "all" } } },
            { when: [{ flag: "cartFixed", op: "eq", value: false }, { flag: "movedSupplies", op: "eq", value: true }], effects: { set: { cargo: "part" } } },
            { when: [{ flag: "cartFixed", op: "eq", value: false }, { flag: "movedSupplies", op: "eq", value: false }], effects: { set: { cargo: "none" } } }
          ],
          next: "return_gate"
        },
        {
          id: "wait_weather",
          label: "Переждать в укрытии хранилища",
          hint: "Время и резерв; помощь Лей — не проигрыш",
          effects: {
            hours: 6,
            charge: -3,
            reserveSpend: 8,
            set: { waited: true, enaSafe: true, contactedTemple: true, enaCondition: "sheltered" }
          },
          next: "wait_shelter"
        },
        {
          id: "spend_reserve",
          label: "Перелить резерв в стабилизатор",
          hint: "Без хода по склону",
          requires: [
            { resource: "reserve", op: "gte", value: 1, reason: "Резерва нет" },
            { resource: "charge", op: "lt", value: 100, reason: "Стабилизатор уже полон" }
          ],
          effects: { transferReserve: true },
          next: "weather_arrive"
        }
      ]
    },

    {
      id: "return_gate",
      node: "temple",
      title: "У храма",
      text: "Склон остался позади. Впереди уже теплел воздух храмовой защиты.",
      variants: [
        {
          when: [{ flag: "cargo", op: "eq", value: "all" }],
          text: "Тележка доскрипела до ворот. Эна держалась рядом, груз был на месте."
        },
        {
          when: [{ flag: "cargo", op: "eq", value: "part" }],
          text: "Они дошли вдвоём. Часть свёртков Ивэй унесла на себе, тяжёлое осталось у хранилища."
        },
        {
          when: [{ flag: "cargo", op: "eq", value: "none" }],
          text: "Они дошли вдвоём. Тяжёлые свёртки пришлось оставить в хранилище."
        }
      ],
      choices: [
        {
          id: "enter_temple",
          label: "Войти в храм",
          effects: { set: { currentNodeTemple: true } },
          resolveEnding: true
        },
        {
          id: "show_indicator",
          label: "Показать Лей индикатор у ворот",
          hint: "Та же встреча, без новых затрат",
          effects: { set: { currentNodeTemple: true } },
          resolveEnding: true
        }
      ]
    },

    {
      id: "wait_shelter",
      node: "storehouse",
      title: "Укрытие",
      text: "Ивэй связалась с храмом через терминал. Лей ответила коротко: сидите, я выйду, как спадёт крупа. В укрытии заряд почти не таял. Эна дремала, прислонившись к стене.",
      variants: [
        {
          when: [{ flag: "visitedStorehouse", op: "eq", value: false }],
          text: "У дорожного знака Ивэй укрылась от крупы и вызвала храм. Лей велела ждать: помощь выйдет, как спадёт ветер. Это не тупик — склон просто нельзя пройти вслепую."
        }
      ],
      choices: [
        {
          id: "wait_morning",
          label: "Дождаться помощи Лей",
          hint: "К утру погода отпустит",
          effects: {
            hours: 4,
            charge: -1,
            set: { waited: true, enaSafe: true, enaCondition: "safe" }
          },
          resolveEnding: true
        },
        {
          id: "check_ena_shelter",
          label: "Проверить Эну и крепления укрытия",
          hint: "Короткая пауза, без выхода на склон",
          requires: [{ flag: "checkedShelter", op: "eq", value: false, reason: "Укрытие уже проверено" }],
          effects: { hours: 1, charge: -1, set: { checkedShelter: true, enaSafe: true } },
          next: "wait_shelter"
        }
      ]
    }
  ],

  endings: [
    {
      id: "ending_a",
      title: "Вернулись вдвоём с грузом",
      priority: 1,
      conditions: [
        { flag: "enaSafe", op: "eq", value: true },
        { flag: "returned", op: "eq", value: true },
        { flag: "cargo", op: "eq", value: "all" },
        { flag: "waited", op: "eq", value: false }
      ],
      text: "Лей встретила их за воротами храма.\n— Ну и долго же вы!\n— Колесо починили.\n— А ногу?\n— Ногу уже здесь, — отозвалась Эна.\nПозже, пока Эну осматривали в храме, Лей принесла Ивэй короткий обломок старой мерной линейки.\n— На твой будущий посох. Не всё же забивать его красивыми вещами.",
      item: {
        id: "ruler_shard",
        name: "Обломок мерной линейки",
        note: "На будущий посох. Не всё же забивать его красивыми вещами."
      }
    },
    {
      id: "ending_b",
      title: "Вернулись вдвоём без части груза",
      priority: 2,
      conditions: [
        { flag: "enaSafe", op: "eq", value: true },
        { flag: "returned", op: "eq", value: true },
        { flag: "waited", op: "eq", value: false }
      ],
      text: "Лей выслушала Ивэй, взглянула на Эну и больше ничего про свёртки не спросила.\n— Утром сходим за остальным. Присядь, тебе тоже надо отогреться.\nПозже Лей принесла ей узкую ленту из паутинной ткани.\n— На память о дороге. Отдохнёшь, и дальше пойдёшь.",
      item: {
        id: "road_ribbon",
        name: "Дорожная лента",
        note: "Подарок Лей на память о дороге."
      }
    },
    {
      id: "ending_c",
      title: "Переждали перемену погоды",
      priority: 3,
      conditions: [
        { flag: "enaSafe", op: "eq", value: true },
        { flag: "waited", op: "eq", value: true }
      ],
      text: "К утру у хранилища появилась Лей с помощниками. Ивэй увидела, как за ночь сквозь пепел пробилась первая зелень.\n— Ну как, весну встретила?\n— Кажется, да.\nЭна отдала Ивэй небольшой завязанный узелок паутинной ткани.\n— На память о том, как не надо возить припасы.",
      item: {
        id: "web_bundle",
        name: "Узелок паутинной ткани",
        note: "На память о том, как не надо возить припасы."
      }
    }
  ]
};
